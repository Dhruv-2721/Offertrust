import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_role
from app.models.models import User, FraudReport, BlacklistEntry, BlacklistAppeal
from app.schemas.schemas import FraudReportRequest, BlacklistCreateRequest, BlacklistAppealRequest
from app.services.audit_service import create_audit_log, create_notification

router = APIRouter(prefix="/fraud", tags=["Fraud & Blacklist"])

@router.get("/reports")
def list_fraud_reports(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(FraudReport).options(joinedload(FraudReport.reporter))
    if current_user.role != "admin":
        query = query.filter(FraudReport.reporter_id == current_user.id)
    
    reports = query.order_by(FraudReport.id.desc()).offset(skip).limit(limit).all()
    results = []
    for r in reports:
        reporter = r.reporter
        results.append({
            "id": r.id,
            "report_reference": r.report_reference,
            "reporter_name": reporter.full_name if reporter else "Anonymous",
            "reported_entity_name": r.reported_entity_name,
            "reported_entity_type": r.reported_entity_type,
            "category": r.category,
            "description": r.description,
            "related_offertrust_id": r.related_offertrust_id,
            "incident_date": r.incident_date,
            "status": r.status,
            "investigator_notes": r.investigator_notes,
            "created_at": r.created_at.isoformat() if r.created_at else None
        })
    return results

@router.post("/reports")
def submit_fraud_report(
    req: FraudReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ref_count = db.query(FraudReport).count() + 101
    report_reference = f"REP-2026-{ref_count:05d}"

    report = FraudReport(
        report_reference=report_reference,
        reporter_id=current_user.id,
        reported_entity_name=req.reported_entity_name,
        reported_entity_type=req.reported_entity_type,
        category=req.category,
        description=req.description,
        related_offertrust_id=req.related_offertrust_id,
        incident_date=req.incident_date or datetime.utcnow().strftime("%Y-%m-%d"),
        status="Submitted"
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    create_audit_log(
        db,
        event_type="FRAUD_REPORT",
        action_description=f"User {current_user.email} filed fraud report {report_reference} against {req.reported_entity_name} ({req.category})",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="FraudReport",
        entity_id=report_reference
    )

    create_notification(
        db,
        user_id=current_user.id,
        title="Fraud Report Submitted",
        message=f"Your report {report_reference} has been received by OfferTrust Compliance. We will investigate promptly.",
        category="fraud"
    )

    return {"message": "Fraud report submitted successfully", "report_reference": report_reference}

@router.patch("/reports/{report_id}/status")
def update_report_status(
    report_id: int,
    payload: dict,
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    report = db.query(FraudReport).filter(FraudReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Fraud report not found")

    new_status = payload.get("status")
    notes = payload.get("notes")
    if new_status:
        report.status = new_status
    if notes:
        report.investigator_notes = notes
    db.commit()

    create_audit_log(
        db,
        event_type="INVESTIGATION_UPDATE",
        action_description=f"Admin {current_user.email} updated fraud report {report.report_reference} to '{new_status}'",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="FraudReport",
        entity_id=report.report_reference
    )

    return {"message": "Report status updated", "status": report.status}

# --- Blacklist & Appeals ---

@router.get("/blacklist")
def list_blacklist(db: Session = Depends(get_db)):
    # Accessible to all logged-in / public transparency without defamatory or private details
    entries = db.query(BlacklistEntry).order_by(BlacklistEntry.id.desc()).all()
    results = []
    for b in entries:
        results.append({
            "id": b.id,
            "case_reference": b.case_reference,
            "entity_name": b.entity_name,
            "entity_type": b.entity_type,
            "entity_identifier": b.entity_identifier,
            "status": b.status,
            "decision_reason": b.decision_reason,
            "verified_evidence_summary": b.verified_evidence_summary,
            "decision_authority": b.decision_authority,
            "decision_date": b.decision_date.strftime("%B %d, %Y") if b.decision_date else None
        })
    return results

@router.post("/blacklist")
def add_blacklist_entry(
    req: BlacklistCreateRequest,
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    bl_count = db.query(BlacklistEntry).count() + 101
    case_ref = f"BL-2026-{bl_count:05d}"

    entry = BlacklistEntry(
        case_reference=case_ref,
        entity_name=req.entity_name,
        entity_type=req.entity_type,
        entity_identifier=req.entity_identifier,
        status=req.status or "Blacklisted",
        decision_reason=req.decision_reason,
        verified_evidence_summary=req.verified_evidence_summary,
        decision_authority="OfferTrust Central Integrity Directorate"
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    create_audit_log(
        db,
        event_type="BLACKLIST_ADD",
        action_description=f"Admin added entity '{req.entity_name}' to Blacklist (Case {case_ref}). Reason: {req.decision_reason}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="BlacklistEntry",
        entity_id=case_ref
    )

    return {"message": "Blacklist record committed", "case_reference": case_ref}

@router.post("/appeals")
def submit_blacklist_appeal(
    req: BlacklistAppealRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    entry = db.query(BlacklistEntry).filter(BlacklistEntry.id == req.blacklist_entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Target blacklist entry not found")

    appeal_count = db.query(BlacklistAppeal).count() + 101
    appeal_ref = f"APL-2026-{appeal_count:05d}"

    appeal = BlacklistAppeal(
        appeal_reference=appeal_ref,
        blacklist_entry_id=entry.id,
        appellant_email=req.appellant_email,
        appeal_reason=req.appeal_reason,
        supporting_evidence=req.supporting_evidence,
        status="Under Review"
    )
    entry.status = "Appeal Under Review"
    db.add(appeal)
    db.commit()
    db.refresh(appeal)

    create_audit_log(
        db,
        event_type="APPEAL_SUBMITTED",
        action_description=f"Appeal {appeal_ref} submitted for Blacklist case {entry.case_reference} by {req.appellant_email}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="BlacklistAppeal",
        entity_id=appeal_ref
    )

    return {"message": "Appeal submitted successfully", "appeal_reference": appeal_ref}

@router.patch("/appeals/{appeal_id}/resolve")
def resolve_appeal(
    appeal_id: int,
    payload: dict,
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    appeal = db.query(BlacklistAppeal).filter(BlacklistAppeal.id == appeal_id).first()
    if not appeal:
        raise HTTPException(status_code=404, detail="Appeal not found")

    decision = payload.get("decision") # Approved (Cleared) or Rejected
    admin_response = payload.get("response")

    appeal.status = decision
    appeal.admin_response = admin_response
    appeal.resolved_at = datetime.utcnow()

    if decision == "Approved":
        appeal.blacklist_entry.status = "Cleared"
    else:
        appeal.blacklist_entry.status = "Blacklisted"

    db.commit()

    create_audit_log(
        db,
        event_type="APPEAL_RESOLVED",
        action_description=f"Admin decided appeal {appeal.appeal_reference}: {decision}. Entry status: {appeal.blacklist_entry.status}",
        actor_id=current_user.id,
        actor_email=current_user.email,
        entity_type="BlacklistAppeal",
        entity_id=appeal.appeal_reference
    )

    return {"message": "Appeal resolved", "decision": decision}
