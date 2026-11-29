from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, JSON, Index
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False) # candidate, hr, company, placement_coordinator, admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    candidate_profile = relationship("CandidateProfile", back_populates="user", uselist=False)
    hr_profile = relationship("HRProfile", back_populates="user", uselist=False)
    company_profile = relationship("Company", back_populates="user", uselist=False)
    notifications = relationship("Notification", back_populates="user")
    audit_logs = relationship("AuditLog", back_populates="actor")


class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    phone = Column(String(50), nullable=True)
    college = Column(String(255), nullable=True)
    degree = Column(String(100), nullable=True)
    graduation_year = Column(Integer, nullable=True)
    skills = Column(String(500), nullable=True)
    linkedin_url = Column(String(255), nullable=True)

    user = relationship("User", back_populates="candidate_profile")
    offers = relationship("Offer", back_populates="candidate")
    consents = relationship("ConsentRecord", back_populates="candidate")


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=True) # If claimed by company user
    name = Column(String(255), unique=True, index=True, nullable=False)
    legal_name = Column(String(255), nullable=True)
    domain = Column(String(150), index=True, nullable=False) # e.g. google.com
    verification_status = Column(String(50), default="Verified") # Verified, Pending, Suspicious, Blacklisted
    cin_registration = Column(String(100), nullable=True)
    industry = Column(String(100), nullable=True)
    logo_url = Column(String(255), nullable=True)
    website = Column(String(255), nullable=True)
    headquarters = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="company_profile")
    hr_personnel = relationship("HRProfile", back_populates="company")
    offers = relationship("Offer", back_populates="company")


class HRProfile(Base):
    __tablename__ = "hr_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    department = Column(String(100), nullable=True)
    designation = Column(String(100), nullable=True)
    official_email = Column(String(255), nullable=False)
    is_identity_verified = Column(Boolean, default=False)
    verification_document = Column(String(255), nullable=True)

    user = relationship("User", back_populates="hr_profile")
    company = relationship("Company", back_populates="hr_personnel")
    consent_requests = relationship("ConsentRecord", back_populates="hr")


class Offer(Base):
    __tablename__ = "offers"

    id = Column(Integer, primary_key=True, index=True)
    offertrust_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. OT-2026-000101
    candidate_id = Column(Integer, ForeignKey("candidate_profiles.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    company_name_raw = Column(String(255), nullable=False)
    job_title = Column(String(255), nullable=False)
    job_location = Column(String(150), nullable=True)
    employment_type = Column(String(50), default="Full-Time") # Full-Time, Internship, Contract
    
    # Financial details
    currency = Column(String(10), default="INR")
    fixed_salary = Column(Float, nullable=False, default=0.0)
    variable_salary = Column(Float, nullable=False, default=0.0)
    total_ctc = Column(Float, nullable=False, default=0.0)
    benefits_summary = Column(Text, nullable=True)

    # Dates
    offer_date = Column(String(50), nullable=True)
    joining_date = Column(String(50), nullable=True)
    expiry_date = Column(String(50), nullable=True)

    # Statuses
    # Verification status: Pending Verification, Verified, Rejected, Expired, Under Investigation
    verification_status = Column(String(50), default="Pending Verification", index=True)
    # Offer status: Offered, Accepted, Declined, Withdrawn, Joined
    offer_status = Column(String(50), default="Offered", index=True)

    # File and Verification Metadata
    file_path = Column(String(500), nullable=True)
    file_hash_sha256 = Column(String(64), index=True, nullable=True)
    file_type = Column(String(20), nullable=True)

    # AI & Verification Risk Details
    risk_score = Column(Integer, default=0) # 0 to 100
    risk_level = Column(String(30), default="Low Risk") # Low Risk, Moderate Risk, High Risk, Critical Risk
    anomalies = Column(JSON, default=list) # List of anomaly strings
    risk_recommendation = Column(Text, nullable=True)
    ocr_extracted_data = Column(JSON, default=dict)
    
    # Official Issuance flag
    is_company_issued = Column(Boolean, default=False)
    issued_by_hr_id = Column(Integer, ForeignKey("hr_profiles.id"), nullable=True)

    verified_at = Column(DateTime, nullable=True)
    verified_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    verification_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    candidate = relationship("CandidateProfile", back_populates="offers")
    company = relationship("Company", back_populates="offers")
    consents = relationship("ConsentRecord", back_populates="offer")

    __table_args__ = (
        Index("ix_offers_cand_status", "candidate_id", "verification_status"),
        Index("ix_offers_comp_status", "company_id", "verification_status"),
        Index("ix_offers_hash_status", "file_hash_sha256", "verification_status"),
    )


class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidate_profiles.id"), nullable=False)
    hr_id = Column(Integer, ForeignKey("hr_profiles.id"), nullable=False)
    offer_id = Column(Integer, ForeignKey("offers.id"), nullable=False)
    
    # Granular Permissions: True = permitted
    allow_company_name = Column(Boolean, default=True)
    allow_job_role = Column(Boolean, default=True)
    allow_total_ctc = Column(Boolean, default=False)
    allow_fixed_salary = Column(Boolean, default=False)
    allow_variable_salary = Column(Boolean, default=False)
    allow_offer_status = Column(Boolean, default=True)
    allow_joining_date = Column(Boolean, default=True)
    allow_document_preview = Column(Boolean, default=False)

    purpose = Column(String(255), nullable=False) # e.g. "Pre-employment verification for Senior SDE"
    status = Column(String(50), default="Pending") # Pending, Approved, Rejected, Revoked, Expired
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    candidate = relationship("CandidateProfile", back_populates="consents")
    hr = relationship("HRProfile", back_populates="consent_requests")
    offer = relationship("Offer", back_populates="consents")

    __table_args__ = (
        Index("ix_consents_cand_status", "candidate_id", "status"),
        Index("ix_consents_hr_offer", "hr_id", "offer_id"),
    )


class FraudReport(Base):
    __tablename__ = "fraud_reports"

    id = Column(Integer, primary_key=True, index=True)
    report_reference = Column(String(50), unique=True, index=True, nullable=False)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    reported_entity_name = Column(String(255), nullable=False)
    reported_entity_type = Column(String(50), nullable=False) # company, hr, candidate, offer
    category = Column(String(100), nullable=False) # Fake Offer, Mismatched Salary, Fake HR Identity, Duplicate Document, Phishing
    description = Column(Text, nullable=False)
    evidence_file_path = Column(String(500), nullable=True)
    related_offertrust_id = Column(String(50), nullable=True)
    incident_date = Column(String(50), nullable=True)
    status = Column(String(50), default="Submitted") # Submitted, Under Review, Evidence Requested, Investigation, Resolved, Rejected
    investigator_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    reporter = relationship("User")

    __table_args__ = (
        Index("ix_fraud_reporter_status", "reporter_id", "status"),
        Index("ix_fraud_status", "status"),
    )


class BlacklistEntry(Base):
    __tablename__ = "blacklist_entries"

    id = Column(Integer, primary_key=True, index=True)
    case_reference = Column(String(50), unique=True, index=True, nullable=False)
    entity_name = Column(String(255), nullable=False)
    entity_type = Column(String(50), nullable=False) # candidate, hr, company
    entity_identifier = Column(String(255), nullable=True) # email or domain or cin
    status = Column(String(50), default="Blacklisted") # Under Investigation, Restricted, Blacklisted, Appeal Submitted, Appeal Under Review, Cleared
    decision_reason = Column(Text, nullable=False)
    verified_evidence_summary = Column(Text, nullable=False)
    decision_authority = Column(String(100), default="OfferTrust Risk & Compliance Committee")
    decision_date = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    appeals = relationship("BlacklistAppeal", back_populates="blacklist_entry")


class BlacklistAppeal(Base):
    __tablename__ = "blacklist_appeals"

    id = Column(Integer, primary_key=True, index=True)
    appeal_reference = Column(String(50), unique=True, index=True, nullable=False)
    blacklist_entry_id = Column(Integer, ForeignKey("blacklist_entries.id"), nullable=False)
    appellant_email = Column(String(255), nullable=False)
    appeal_reason = Column(Text, nullable=False)
    supporting_evidence = Column(Text, nullable=True)
    status = Column(String(50), default="Under Review") # Under Review, Approved, Rejected
    admin_response = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    blacklist_entry = relationship("BlacklistEntry", back_populates="appeals")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(50), default="system") # offer, consent, fraud, security
    link_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    actor_email = Column(String(255), nullable=True)
    event_type = Column(String(100), nullable=False) # LOGIN, UPLOAD_OFFER, CONSENT_REQUEST, CONSENT_GRANT, VERIFY_OFFER, FRAUD_REPORT, BLACKLIST_ADD
    entity_type = Column(String(100), nullable=True)
    entity_id = Column(String(100), nullable=True)
    action_description = Column(Text, nullable=False)
    prev_hash = Column(String(64), nullable=True) # Tamper-evident hash chain
    event_hash = Column(String(64), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)

    actor = relationship("User", back_populates="audit_logs")

    __table_args__ = (
        Index("ix_audit_actor_time", "actor_id", "timestamp"),
        Index("ix_audit_event_type", "event_type"),
    )
