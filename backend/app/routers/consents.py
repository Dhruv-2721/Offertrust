from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.models import User, ConsentRecord, Offer, HRProfile, CandidateProfile
from app.schemas.schemas import ConsentCreateRequest, ConsentUpdateRequest
from app.services.audit_service import create_audit_log, create_notification

router = APIRouter(prefix="/consents", tags=["Consent Management"])

@router.get("")
def list_consents(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(ConsentRecord).options(
        joinedload(ConsentRecord.candidate).joinedload(CandidateProfile.user),
        joinedload(ConsentRecord.hr).joinedload(HRProfile.user),
        joinedload(ConsentRecord.hr).joinedload(HRProfile.company),
        joinedload(ConsentRecord.offer)
    )
    if current_user.role == "candidate":
        cand = current_user.candidate_profile
        if not cand:
            return []
        query = query.filter(ConsentRecord.candidate_id == cand.id)
    elif current_user.role == "hr":
        hr = current_user.hr_profile
        if not hr:
            return []
        query = query.filter(ConsentRecord.hr_id == hr.id)
    # Admin sees all

    records = query.order_by(ConsentRecord.id.desc()).offset(skip).limit(limit).all()
    results = []
    for c in records:
        cand_user = c.candidate.user if c.candidate else None
        hr_user = c.hr.user if c.hr else None
        comp = c.hr.company if c.hr else None
        results.append({
            "id": c.id,
            "offer_id": c.offer_id,
            "offertrust_id": c.offer.offertrust_id if c.offer else None,
            "candidate_name": cand_user.full_name if cand_user else "Candidate",
            "candidate_email": cand_user.email if cand_user else None,
            "hr_name": hr_user.full_name if hr_user else "Recruiter",
            "hr_email": c.hr.official_email if c.hr else None,
            "hr_company": comp.name if comp else "External Enterprise",
            "purpose": c.purpose,
            "status": c.status,
            "allow_company_name": c.allow_company_name,
            "allow_job_role": c.allow_job_role,
            "allow_total_ctc": c.allow_total_ctc,
            "allow_fixed_salary": c.allow_fixed_salary,
            "allow_variable_salary": c.allow_variable_salary,
            "allow_offer_status": c.allow_offer_status,
            "allow_joining_date": c.allow_joining_date,
            "allow_document_preview": c.allow_document_preview,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "expires_at": c.expires_at.isoformat() if c.expires_at else None
        })
    return results

@router.post("/request")
def request_candidate_consent(
    req: ConsentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "hr":
        raise HTTPException(status_code=403, detail="Only verified HR professionals can request candidate consent")

    hr = current_user.hr_profile
    if not hr:
        raise HTTPException(status_code=400, detail="HR profile not found. Please complete profile setup.")

    offer = db.query(Offer).filter(Offer.id == req.offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    # Create consent record
    consent = ConsentRecord(
        candidate_id=offer.candidate_id,
        hr_id=hr.id,
        offer_id=offer.id,
        purpose=req.purpose,
        status="Pending",
        expires_at=datetime.utcnow() + timedelta(days=14)
    )
    db.add(consent)
    db.commit()
    db.refresh(consent)

    create_audit_log(
        db,
        event_type="CONSENT_REQUEST",
        action_description=f"HR {current_user.email} requested consent to view offer details for {offer.offertrust_id}. Purpose: {req.purpose}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="ConsentRecord",
        entity_id=str(consent.id)
    )

    if offer.candidate and offer.candidate.user_id:
        comp_name = hr.company.name if hr.company else "A recruiting firm"
        create_notification(
            db,
            user_id=offer.candidate.user_id,
            title=f"Compensation Access Request: {comp_name}",
            message=f"{current_user.full_name} from {comp_name} is requesting permission to verify your offer ({offer.offertrust_id}).",
            category="consent",
            link_url="/candidate/consent"
        )

    return {"message": "Consent request submitted successfully", "consent_id": consent.id}

@router.patch("/{consent_id}")
def update_candidate_consent(
    consent_id: int,
    req: ConsentUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    consent = db.query(ConsentRecord).filter(ConsentRecord.id == consent_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent record not found")

    # Only candidate can update consent
    if current_user.role != "candidate" or consent.candidate.user_id != current_user.id:
        if current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Permission denied to alter candidate consent parameters")

    consent.status = req.status
    if req.allow_company_name is not None: consent.allow_company_name = req.allow_company_name
    if req.allow_job_role is not None: consent.allow_job_role = req.allow_job_role
    if req.allow_total_ctc is not None: consent.allow_total_ctc = req.allow_total_ctc
    if req.allow_fixed_salary is not None: consent.allow_fixed_salary = req.allow_fixed_salary
    if req.allow_variable_salary is not None: consent.allow_variable_salary = req.allow_variable_salary
    if req.allow_offer_status is not None: consent.allow_offer_status = req.allow_offer_status
    if req.allow_joining_date is not None: consent.allow_joining_date = req.allow_joining_date
    if req.allow_document_preview is not None: consent.allow_document_preview = req.allow_document_preview

    db.commit()

    create_audit_log(
        db,
        event_type=f"CONSENT_{req.status.upper()}",
        action_description=f"Candidate updated consent #{consent_id} to {req.status}. Total CTC allowed: {consent.allow_total_ctc}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="ConsentRecord",
        entity_id=str(consent.id)
    )

    if consent.hr and consent.hr.user_id:
        create_notification(
            db,
            user_id=consent.hr.user_id,
            title=f"Consent {req.status}",
            message=f"Candidate has {req.status.lower()} your consent request for offer {consent.offer.offertrust_id}.",
            category="consent",
            link_url="/hr/verify"
        )

    return {"message": f"Consent successfully updated to {req.status}", "consent": req.dict()}
