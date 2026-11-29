from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str
    role: str # candidate, hr, company, placement_coordinator, admin
    # optional profile data
    company_name: Optional[str] = None
    official_email: Optional[str] = None
    college: Optional[str] = None

class OfferCreateRequest(BaseModel):
    candidate_id: Optional[int] = None # if issued by HR/Company
    candidate_email: Optional[str] = None
    candidate_name: Optional[str] = None
    company_name: str
    job_title: str
    job_location: Optional[str] = "Bengaluru, India"
    employment_type: Optional[str] = "Full-Time"
    currency: Optional[str] = "INR"
    fixed_salary: float
    variable_salary: float
    total_ctc: float
    benefits_summary: Optional[str] = None
    offer_date: Optional[str] = None
    joining_date: Optional[str] = None
    expiry_date: Optional[str] = None

class OfferStatusUpdateRequest(BaseModel):
    offer_status: str # Offered, Accepted, Declined, Withdrawn, Joined

class VerificationDecisionRequest(BaseModel):
    verification_status: str # Verified, Rejected, Under Investigation
    notes: Optional[str] = None

class ConsentCreateRequest(BaseModel):
    offer_id: int
    purpose: str
    requested_fields: Optional[List[str]] = None

class ConsentUpdateRequest(BaseModel):
    status: str # Approved, Rejected, Revoked
    allow_company_name: Optional[bool] = True
    allow_job_role: Optional[bool] = True
    allow_total_ctc: Optional[bool] = False
    allow_fixed_salary: Optional[bool] = False
    allow_variable_salary: Optional[bool] = False
    allow_offer_status: Optional[bool] = True
    allow_joining_date: Optional[bool] = True
    allow_document_preview: Optional[bool] = False

class FraudReportRequest(BaseModel):
    reported_entity_name: str
    reported_entity_type: str
    category: str
    description: str
    related_offertrust_id: Optional[str] = None
    incident_date: Optional[str] = None

class BlacklistCreateRequest(BaseModel):
    entity_name: str
    entity_type: str
    entity_identifier: Optional[str] = None
    decision_reason: str
    verified_evidence_summary: str
    status: Optional[str] = "Blacklisted"

class BlacklistAppealRequest(BaseModel):
    blacklist_entry_id: int
    appellant_email: str
    appeal_reason: str
    supporting_evidence: Optional[str] = None
