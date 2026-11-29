from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.models import Offer, Company

router = APIRouter(prefix="/public", tags=["Public Verification"])

@router.get("/verify/{offertrust_id}")
def public_verify_offer(offertrust_id: str, db: Session = Depends(get_db)):
    """
    Public verification endpoint accessed via QR code or ID lookup.
    NEVER exposes candidate PII, candidate email, or confidential compensation numbers.
    """
    offer = db.query(Offer).filter(Offer.offertrust_id == offertrust_id).first()
    if not offer:
        return {
            "found": False,
            "status": "Record Not Found",
            "message": f"No recruitment offer found matching OfferTrust ID {offertrust_id}. Please check the ID or report potential recruitment fraud."
        }

    company_verified = False
    company_legal = None
    if offer.company:
        company_verified = (offer.company.verification_status == "Verified")
        company_legal = offer.company.legal_name or offer.company.name

    return {
        "found": True,
        "offertrust_id": offer.offertrust_id,
        "company_name": offer.company_name_raw,
        "company_verified": company_verified,
        "company_legal_name": company_legal,
        "job_title": offer.job_title,
        "job_location": offer.job_location,
        "employment_type": offer.employment_type,
        "verification_status": offer.verification_status, # Verified, Pending Verification, Rejected, Expired
        "offer_date": offer.offer_date,
        "verified_at": offer.verified_at.strftime("%B %d, %Y") if offer.verified_at else None,
        "document_integrity": "Cryptographically Sealed (SHA-256)" if offer.file_hash_sha256 else "Standard",
        "file_hash_sha256": offer.file_hash_sha256[:16] + "..." + offer.file_hash_sha256[-8:] if offer.file_hash_sha256 else None,
        "is_official_enterprise_issuance": offer.is_company_issued,
        "notice": "In accordance with candidate privacy regulations, individual identity and exact compensation figures are strictly protected under candidate consent protocols."
    }

@router.post("/verify-hash")
def public_verify_hash(payload: dict, db: Session = Depends(get_db)):
    file_hash = payload.get("file_hash")
    if not file_hash:
        raise HTTPException(status_code=400, detail="Missing file_hash")
    
    matched = db.query(Offer).filter(Offer.file_hash_sha256 == file_hash).first()
    if not matched:
        return {
            "matches": False,
            "message": "Document SHA-256 hash does not match any registered genuine offer on the OfferTrust ledger."
        }
    return {
        "matches": True,
        "offertrust_id": matched.offertrust_id,
        "company_name": matched.company_name_raw,
        "job_title": matched.job_title,
        "verification_status": matched.verification_status
    }
