import os
import time
import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session, joinedload
from app.core.database import get_db
from app.core.config import settings
from app.core.dependencies import get_current_user, require_role
from app.models.models import User, Offer, CandidateProfile, Company, HRProfile
from app.schemas.schemas import OfferCreateRequest, OfferStatusUpdateRequest, VerificationDecisionRequest
from app.services.verification_service import compute_file_hash, extract_text_from_file, parse_offer_text, perform_ai_risk_assessment
from app.services.audit_service import create_audit_log, create_notification
from app.services.metrics_service import metrics_service
from app.services.pdf_service import generate_offer_pdf

router = APIRouter(prefix="/offers", tags=["Offers"])

@router.get("")
def list_offers(
    role_scope: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Offer).options(
        joinedload(Offer.candidate).joinedload(CandidateProfile.user),
        joinedload(Offer.company)
    )
    
    if current_user.role == "candidate":
        cand = current_user.candidate_profile
        if not cand:
            return []
        query = query.filter(Offer.candidate_id == cand.id)
    elif current_user.role == "company":
        comp = current_user.company_profile
        if not comp:
            return []
        query = query.filter(Offer.company_id == comp.id)
    elif current_user.role == "hr":
        hr = current_user.hr_profile
        if hr and hr.company_id:
            query = query.filter(Offer.company_id == hr.company_id)
        else:
            return []
    # placement_coordinator and admin see all (privacy filtered where required)

    offers = query.order_by(Offer.id.desc()).offset(skip).limit(limit).all()
    results = []
    for o in offers:
        cand_user = o.candidate.user if o.candidate else None
        results.append({
            "id": o.id,
            "offertrust_id": o.offertrust_id,
            "company_name": o.company_name_raw,
            "job_title": o.job_title,
            "job_location": o.job_location,
            "employment_type": o.employment_type,
            "currency": o.currency,
            "fixed_salary": o.fixed_salary,
            "variable_salary": o.variable_salary,
            "total_ctc": o.total_ctc,
            "benefits_summary": o.benefits_summary,
            "offer_date": o.offer_date,
            "joining_date": o.joining_date,
            "expiry_date": o.expiry_date,
            "verification_status": o.verification_status,
            "offer_status": o.offer_status,
            "risk_score": o.risk_score,
            "risk_level": o.risk_level,
            "anomalies": o.anomalies,
            "risk_recommendation": o.risk_recommendation,
            "file_hash_sha256": o.file_hash_sha256,
            "file_path": o.file_path,
            "candidate_name": cand_user.full_name if cand_user else "Confidential",
            "candidate_email": cand_user.email if cand_user and current_user.role in ["admin", "candidate"] else None,
            "created_at": o.created_at.isoformat() if o.created_at else None
        })
    return results

@router.get("/{offertrust_id}")
def get_offer_details(
    offertrust_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    offer = db.query(Offer).options(
        joinedload(Offer.candidate).joinedload(CandidateProfile.user),
        joinedload(Offer.company)
    ).filter(Offer.offertrust_id == offertrust_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    # Authorization rules
    cand = offer.candidate
    is_owner = (cand and cand.user_id == current_user.id)
    is_company_owner = (offer.company and offer.company.user_id == current_user.id)
    is_admin = (current_user.role == "admin")

    # For HR, check consent
    has_hr_consent = False
    consent_obj = None
    if current_user.role == "hr" and current_user.hr_profile:
        from app.models.models import ConsentRecord
        consent = db.query(ConsentRecord).filter(
            ConsentRecord.offer_id == offer.id,
            ConsentRecord.hr_id == current_user.hr_profile.id,
            ConsentRecord.status == "Approved"
        ).first()
        if consent:
            has_hr_consent = True
            consent_obj = consent

    cand_user = cand.user if cand else None

    # Build response with privacy masking
    res = {
        "id": offer.id,
        "offertrust_id": offer.offertrust_id,
        "company_name": offer.company_name_raw,
        "job_title": offer.job_title,
        "job_location": offer.job_location,
        "verification_status": offer.verification_status,
        "offer_status": offer.offer_status,
        "risk_score": offer.risk_score if (is_owner or is_admin or is_company_owner) else None,
        "risk_level": offer.risk_level if (is_owner or is_admin or is_company_owner) else None,
        "anomalies": offer.anomalies if (is_owner or is_admin or is_company_owner) else [],
        "risk_recommendation": offer.risk_recommendation if (is_owner or is_admin) else None,
        "file_hash_sha256": offer.file_hash_sha256,
        "created_at": offer.created_at.isoformat() if offer.created_at else None,
        "verified_at": offer.verified_at.isoformat() if offer.verified_at else None,
    }

    # Compensation access check
    can_view_comp = is_owner or is_admin or is_company_owner or (has_hr_consent and consent_obj.allow_total_ctc)
    if can_view_comp:
        res["total_ctc"] = offer.total_ctc
        res["fixed_salary"] = offer.fixed_salary if (is_owner or is_admin or is_company_owner or (has_hr_consent and consent_obj.allow_fixed_salary)) else None
        res["variable_salary"] = offer.variable_salary if (is_owner or is_admin or is_company_owner or (has_hr_consent and consent_obj.allow_variable_salary)) else None
        res["currency"] = offer.currency

        # Log confidential compensation access by HR under consent
        if current_user.role == "hr" and has_hr_consent and consent_obj:
            create_audit_log(
                db,
                event_type="CONFIDENTIAL_COMPENSATION_ACCESSED",
                action_description=f"Recruiter {current_user.email} accessed consent-gated compensation data for offer {offer.offertrust_id} (Consent ID: {consent_obj.id})",
                actor_id=current_user.id,
                actor_email=current_user.email,
                entity_type="Offer",
                entity_id=str(offer.id)
            )
    else:
        res["total_ctc"] = None
        res["compensation_masked"] = True

    if is_owner or is_admin:
        res["candidate_name"] = cand_user.full_name if cand_user else None
        res["candidate_email"] = cand_user.email if cand_user else None
        res["file_path"] = offer.file_path
        res["ocr_extracted_data"] = offer.ocr_extracted_data

    return res

@router.post("/upload")
async def upload_offer_letter(
    file: UploadFile = File(...),
    company_name: Optional[str] = Form(None),
    job_title: Optional[str] = Form(None),
    total_ctc: Optional[float] = Form(None),
    fixed_salary: Optional[float] = Form(None),
    variable_salary: Optional[float] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "candidate":
        raise HTTPException(status_code=403, detail="Only candidates can upload offer documents for verification")

    cand = current_user.candidate_profile
    if not cand:
        cand = CandidateProfile(user_id=current_user.id)
        db.add(cand)
        db.commit()
        db.refresh(cand)

    # 1. Security Validations: Max File Size (10MB) & Allowed MIME Extensions
    ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
    ALLOWED_CONTENT_TYPES = {"application/pdf", "image/png", "image/jpeg", "image/jpg"}
    
    file_ext = os.path.splitext(file.filename or "")[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS or (file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Forbidden file type. Only authentic PDF, PNG, and JPEG documents are permitted."
        )

    file_bytes = await file.read()
    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds the 10MB upload limit."
        )

    t_start = time.perf_counter()

    # Magic Bytes Signature Verification
    if file_ext == ".pdf" and not file_bytes.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid PDF header structure.")
    elif file_ext in [".png"] and not file_bytes.startswith(b"\x89PNG"):
        raise HTTPException(status_code=400, detail="Corrupted or invalid PNG header structure.")

    t0 = time.perf_counter()
    file_hash = compute_file_hash(file_bytes)
    hashing_ms = (time.perf_counter() - t0) * 1000

    # Save file securely
    unique_filename = f"{uuid.uuid4().hex}_{file.filename}"
    file_save_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    with open(file_save_path, "wb") as f:
        f.write(file_bytes)

    # 2. Extract OCR Text
    t1 = time.perf_counter()
    raw_text = extract_text_from_file(file_save_path, file_bytes)
    extracted = parse_offer_text(raw_text)
    ocr_ms = (time.perf_counter() - t1) * 1000

    final_company = (company_name or extracted.get("company_name") or "Unspecified Company").strip()
    final_role = (job_title or extracted.get("job_title") or "Software Engineer").strip()
    final_ctc = float(total_ctc or extracted.get("total_ctc") or 1200000.0)
    final_fixed = float(fixed_salary or extracted.get("fixed_salary") or (final_ctc * 0.85))
    final_variable = float(variable_salary or extracted.get("variable_salary") or (final_ctc - final_fixed))

    # Match registered company
    comp = db.query(Company).filter(Company.name.ilike(f"%{final_company}%")).first()

    # 3. AI Risk Assessment & Duplicate Detection
    t2 = time.perf_counter()
    risk_score, risk_level, anomalies, recommendation = perform_ai_risk_assessment(
        db=db,
        candidate_id=cand.id,
        company_name=final_company,
        job_title=final_role,
        fixed_salary=final_fixed,
        variable_salary=final_variable,
        total_ctc=final_ctc,
        file_hash=file_hash,
        extracted_data=extracted
    )
    risk_ms = (time.perf_counter() - t2) * 1000
    total_pipeline_ms = (time.perf_counter() - t_start) * 1000

    metrics_service.record_document_pipeline(
        hashing_ms=hashing_ms,
        ocr_ms=ocr_ms,
        risk_ms=risk_ms,
        total_ms=total_pipeline_ms,
        success=True
    )

    # Generate OfferTrust ID
    offer_count = db.query(Offer).count() + 101
    offertrust_id = f"OT-2026-{offer_count:06d}"

    # Auto verification rule: If risk score < 25 and company pre-verified, auto-mark verified
    v_status = "Pending Verification"
    if risk_score <= 15 and comp and comp.verification_status == "Verified":
        v_status = "Verified"

    new_offer = Offer(
        offertrust_id=offertrust_id,
        candidate_id=cand.id,
        company_id=comp.id if comp else None,
        company_name_raw=final_company,
        job_title=final_role,
        fixed_salary=final_fixed,
        variable_salary=final_variable,
        total_ctc=final_ctc,
        offer_date=extracted.get("offer_date") or datetime.utcnow().strftime("%Y-%m-%d"),
        joining_date=extracted.get("joining_date") or "2027-01-15",
        verification_status=v_status,
        offer_status="Offered",
        file_path=file_save_path,
        file_hash_sha256=file_hash,
        file_type=os.path.splitext(file.filename)[1].lower(),
        risk_score=risk_score,
        risk_level=risk_level,
        anomalies=anomalies,
        risk_recommendation=recommendation,
        ocr_extracted_data=extracted,
        verified_at=datetime.utcnow() if v_status == "Verified" else None
    )
    db.add(new_offer)
    db.commit()
    db.refresh(new_offer)

    create_audit_log(
        db,
        event_type="UPLOAD_OFFER",
        action_description=f"Candidate uploaded offer document for {final_company}. Verification: {v_status}, Risk: {risk_score}/100",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="Offer",
        entity_id=offertrust_id
    )

    create_notification(
        db,
        user_id=current_user.id,
        title=f"Offer Uploaded: {final_company}",
        message=f"Offer {offertrust_id} is currently '{v_status}' with AI Risk Rating: {risk_level} ({risk_score}/100).",
        category="offer",
        link_url=f"/offers/{offertrust_id}"
    )

    return {
        "message": "Offer letter uploaded and processed successfully",
        "offertrust_id": offertrust_id,
        "verification_status": v_status,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "anomalies": anomalies,
        "extracted_data": extracted,
        "file_hash": file_hash
    }

@router.post("/issue")
def issue_company_offer(
    req: OfferCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role not in ["company", "hr"]:
        raise HTTPException(status_code=403, detail="Only Companies or HR can officially issue offer letters")

    # Target candidate
    target_cand = None
    if req.candidate_email:
        cand_user = db.query(User).filter(User.email == req.candidate_email.lower()).first()
        if cand_user and cand_user.candidate_profile:
            target_cand = cand_user.candidate_profile
    if not target_cand and req.candidate_id:
        target_cand = db.query(CandidateProfile).filter(CandidateProfile.id == req.candidate_id).first()

    if not target_cand:
        # Create a stub candidate account or pick first for demo
        first_cand = db.query(CandidateProfile).first()
        target_cand = first_cand

    # Match company
    comp = None
    if current_user.role == "company" and current_user.company_profile:
        comp = current_user.company_profile
    elif current_user.role == "hr" and current_user.hr_profile:
        comp = current_user.hr_profile.company

    comp_name = comp.name if comp else req.company_name
    offer_count = db.query(Offer).count() + 101
    offertrust_id = f"OT-2026-{offer_count:06d}"

    # Generate genuine PDF with Seal
    pdf_filename = f"{offertrust_id}_Official_Offer.pdf"
    pdf_path = os.path.join(settings.UPLOAD_DIR, pdf_filename)
    cand_name = req.candidate_name or (target_cand.user.full_name if target_cand else "Prospective Candidate")
    
    generate_offer_pdf(
        candidate_name=cand_name,
        company_name=comp_name,
        job_title=req.job_title,
        job_location=req.job_location or "Bengaluru, India",
        fixed_salary=req.fixed_salary,
        variable_salary=req.variable_salary,
        total_ctc=req.total_ctc,
        currency=req.currency or "INR",
        offer_date=req.offer_date or datetime.utcnow().strftime("%B %d, %Y"),
        joining_date=req.joining_date or "January 15, 2027",
        offertrust_id=offertrust_id,
        output_path=pdf_path
    )

    with open(pdf_path, "rb") as f:
        file_hash = compute_file_hash(f.read())

    new_offer = Offer(
        offertrust_id=offertrust_id,
        candidate_id=target_cand.id,
        company_id=comp.id if comp else None,
        company_name_raw=comp_name,
        job_title=req.job_title,
        job_location=req.job_location,
        employment_type=req.employment_type,
        currency=req.currency or "INR",
        fixed_salary=req.fixed_salary,
        variable_salary=req.variable_salary,
        total_ctc=req.total_ctc,
        benefits_summary=req.benefits_summary,
        offer_date=req.offer_date or datetime.utcnow().strftime("%Y-%m-%d"),
        joining_date=req.joining_date,
        expiry_date=req.expiry_date,
        verification_status="Verified", # Company directly issued = Verified
        offer_status="Offered",
        file_path=pdf_path,
        file_hash_sha256=file_hash,
        file_type=".pdf",
        risk_score=0,
        risk_level="Low Risk",
        anomalies=[],
        risk_recommendation="Official verified offer issued directly by enterprise authorized credentials.",
        is_company_issued=True,
        issued_by_hr_id=current_user.hr_profile.id if current_user.hr_profile else None,
        verified_at=datetime.utcnow(),
        verified_by_user_id=current_user.id
    )
    db.add(new_offer)
    db.commit()
    db.refresh(new_offer)

    create_audit_log(
        db,
        event_type="OFFER_ISSUED",
        action_description=f"Company/HR issued officially verified offer {offertrust_id} for {cand_name} at {comp_name}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="Offer",
        entity_id=offertrust_id
    )

    if target_cand and target_cand.user_id:
        create_notification(
            db,
            user_id=target_cand.user_id,
            title="Official Verified Offer Received!",
            message=f"{comp_name} has officially issued you an OfferTrust-verified offer for {req.job_title}.",
            category="offer",
            link_url=f"/offers/{offertrust_id}"
        )

    return {
        "message": "Official offer issued and verified successfully",
        "offertrust_id": offertrust_id,
        "verification_status": "Verified",
        "pdf_download_url": f"/api/offers/download/{offertrust_id}"
    }

@router.patch("/{offertrust_id}/status")
def update_offer_status(
    offertrust_id: str,
    req: OfferStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    offer = db.query(Offer).options(
        joinedload(Offer.candidate).joinedload(CandidateProfile.user),
        joinedload(Offer.company)
    ).filter(Offer.offertrust_id == offertrust_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    # Validate permission
    cand = offer.candidate
    is_cand = (cand and cand.user_id == current_user.id)
    is_company = (offer.company and offer.company.user_id == current_user.id)
    is_admin = (current_user.role == "admin")

    if not (is_cand or is_company or is_admin):
        raise HTTPException(status_code=403, detail="Permission denied to update offer employment status")

    old_status = offer.offer_status
    offer.offer_status = req.offer_status
    db.commit()

    create_audit_log(
        db,
        event_type="OFFER_STATUS_UPDATE",
        action_description=f"Offer {offertrust_id} status changed from {old_status} to {req.offer_status}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="Offer",
        entity_id=offertrust_id
    )

    return {"message": "Offer status updated successfully", "new_status": req.offer_status}

@router.post("/{offertrust_id}/verify-decision")
def review_verification_decision(
    offertrust_id: str,
    req: VerificationDecisionRequest,
    current_user: User = Depends(require_role(["admin", "company"])),
    db: Session = Depends(get_db)
):
    offer = db.query(Offer).options(
        joinedload(Offer.candidate).joinedload(CandidateProfile.user),
        joinedload(Offer.company)
    ).filter(Offer.offertrust_id == offertrust_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    offer.verification_status = req.verification_status
    offer.verification_notes = req.notes
    offer.verified_at = datetime.utcnow()
    offer.verified_by_user_id = current_user.id
    db.commit()

    create_audit_log(
        db,
        event_type="VERIFICATION_DECISION",
        action_description=f"Offer {offertrust_id} marked as {req.verification_status} by {current_user.email}. Notes: {req.notes}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="Offer",
        entity_id=offertrust_id
    )

    if offer.candidate and offer.candidate.user_id:
        create_notification(
            db,
            user_id=offer.candidate.user_id,
            title=f"Verification Update: {offer.company_name_raw}",
            message=f"Your offer {offertrust_id} is now '{req.verification_status}'.",
            category="offer",
            link_url=f"/offers/{offertrust_id}"
        )

    return {"message": "Verification decision recorded", "status": req.verification_status}

@router.get("/download/{offertrust_id}")
def download_offer_document(
    offertrust_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    from fastapi.responses import FileResponse
    offer = db.query(Offer).options(
        joinedload(Offer.candidate).joinedload(CandidateProfile.user),
        joinedload(Offer.company)
    ).filter(Offer.offertrust_id == offertrust_id).first()
    if not offer or not offer.file_path or not os.path.exists(offer.file_path):
        raise HTTPException(status_code=404, detail="Document file not found")

    cand = offer.candidate
    is_owner = (cand and cand.user_id == current_user.id)
    is_admin = (current_user.role == "admin")
    is_company = (offer.company and offer.company.user_id == current_user.id)

    if not (is_owner or is_admin or is_company):
        raise HTTPException(status_code=403, detail="Unauthorized access to confidential offer document")

    return FileResponse(
        offer.file_path,
        filename=f"OfferTrust_{offertrust_id}.pdf",
        media_type="application/pdf"
    )
