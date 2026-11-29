import os
from datetime import datetime, timedelta
from app.core.database import SessionLocal, Base, engine
from app.core.security import hash_password
from app.models.models import (
    User, CandidateProfile, HRProfile, Company, Offer, ConsentRecord,
    FraudReport, BlacklistEntry, BlacklistAppeal, Notification, AuditLog
)
from app.services.pdf_service import generate_offer_pdf
from app.services.verification_service import compute_file_hash
from app.core.config import settings

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Check if already seeded
    if db.query(User).count() > 0:
        print("Database already contains data, skipping seed.")
        db.close()
        return

    print("Seeding OfferTrust realistic demo data...")

    # 1. Create Core Users
    # Admin
    admin_user = User(
        email="admin@offertrust.io",
        hashed_password=hash_password("admin123"),
        full_name="Sarah Jenkins (Lead Integrity Director)",
        role="admin"
    )
    # Placement Coordinator
    coord_user = User(
        email="coordinator@nitk.edu",
        hashed_password=hash_password("coord123"),
        full_name="Prof. Rajesh Sharma",
        role="placement_coordinator"
    )
    # Company User
    comp_user_google = User(
        email="recruiting@google.com",
        hashed_password=hash_password("company123"),
        full_name="Google Talent Global LLC",
        role="company"
    )
    # HR User
    hr_user = User(
        email="priya.verma@microsoft.com",
        hashed_password=hash_password("hr123"),
        full_name="Priya Verma (Sr. University Recruiter)",
        role="hr"
    )
    # Candidates
    candidates_data = [
        ("arjun.mehta@gmail.com", "Arjun Mehta", "IIT Bombay", "Computer Science", 2026),
        ("ananya.sharma@gmail.com", "Ananya Sharma", "NIT Karnataka", "Information Technology", 2026),
        ("rohit.kumar@gmail.com", "Rohit Kumar", "BITS Pilani", "Electrical Engineering", 2026),
        ("sneha.patel@gmail.com", "Sneha Patel", "IIIT Hyderabad", "Computer Science", 2026),
        ("vikram.aditya@gmail.com", "Vikram Aditya", "DTU Delhi", "Software Engineering", 2026),
        ("tanvi.joshi@gmail.com", "Tanvi Joshi", "VIT Vellore", "Data Science", 2026),
        ("karthik.rajan@gmail.com", "Karthik Rajan", "PSG Tech", "AI & Machine Learning", 2026),
        ("meera.nair@gmail.com", "Meera Nair", "College of Engineering Guindy", "Information Science", 2026),
        ("dev.malhotra@gmail.com", "Dev Malhotra", "Thapar University", "Computer Engineering", 2026),
        ("rhea.sen@gmail.com", "Rhea Sen", "Manipal University", "Cybersecurity", 2026),
    ]

    db.add_all([admin_user, coord_user, comp_user_google, hr_user])
    db.commit()

    cand_entities = []
    for email, name, college, degree, grad_yr in candidates_data:
        u = User(
            email=email,
            hashed_password=hash_password("candidate123"),
            full_name=name,
            role="candidate"
        )
        db.add(u)
        db.commit()
        db.refresh(u)
        cand = CandidateProfile(
            user_id=u.id,
            college=college,
            degree=degree,
            graduation_year=grad_yr,
            skills="Python, React, TypeScript, FastAPI, System Design, SQL",
            phone="+91 98765 43210"
        )
        db.add(cand)
        db.commit()
        db.refresh(cand)
        cand_entities.append((u, cand))

    # 2. Create Companies
    companies_info = [
        ("Google India Pvt Ltd", "Google LLC", "google.com", "Verified", "U72900KA2003PTC033028", "Bengaluru, India", comp_user_google.id),
        ("Microsoft Corporation India", "Microsoft Global Services", "microsoft.com", "Verified", "U72200DL1988PTC031442", "Hyderabad, India", None),
        ("Amazon Development Centre", "Amazon Web Services", "amazon.com", "Verified", "U72200KA2004FTC034514", "Bengaluru, India", None),
        ("Flipkart Internet Pvt Ltd", "Flipkart Group", "flipkart.com", "Verified", "U51109KA2012PTC066107", "Bengaluru, India", None),
        ("ShadowApex Global Consultancy", "Apex Corp Unregistered", "apextech-recruitment.xyz", "Suspicious", None, "Remote Office", None),
    ]
    comp_entities = []
    for name, legal, domain, v_stat, cin, hq, u_id in companies_info:
        c = Company(
            user_id=u_id,
            name=name,
            legal_name=legal,
            domain=domain,
            verification_status=v_stat,
            cin_registration=cin,
            headquarters=hq,
            industry="Software & Internet Technologies",
            description=f"Leading technology organization operating in {hq}."
        )
        db.add(c)
        db.commit()
        db.refresh(c)
        comp_entities.append(c)

    # Attach HR Profile
    hr_profile = HRProfile(
        user_id=hr_user.id,
        company_id=comp_entities[1].id, # Microsoft
        department="University Recruiting",
        designation="Lead Talent Acquisition Partner",
        official_email="priya.verma@microsoft.com",
        is_identity_verified=True
    )
    db.add(hr_profile)
    db.commit()
    db.refresh(hr_profile)

    # 3. Create Sample Offers (Including Genuine, Pending, Suspicious, Duplicate, and Math Mismatch)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    
    # Offer 1: Genuine Verified Offer (Google -> Arjun Mehta)
    pdf1_path = os.path.join(settings.UPLOAD_DIR, "OT-2026-000101_Official_Offer.pdf")
    generate_offer_pdf(
        candidate_name=cand_entities[0][0].full_name,
        company_name=comp_entities[0].name,
        job_title="Software Development Engineer I",
        job_location="Bengaluru, India",
        fixed_salary=1800000.0,
        variable_salary=450000.0,
        total_ctc=2250000.0,
        currency="INR",
        offer_date="2026-10-15",
        joining_date="2027-01-10",
        offertrust_id="OT-2026-000101",
        output_path=pdf1_path
    )
    with open(pdf1_path, "rb") as f:
        pdf1_hash = compute_file_hash(f.read())

    offer1 = Offer(
        offertrust_id="OT-2026-000101",
        candidate_id=cand_entities[0][1].id,
        company_id=comp_entities[0].id,
        company_name_raw=comp_entities[0].name,
        job_title="Software Development Engineer I",
        job_location="Bengaluru, India",
        fixed_salary=1800000.0,
        variable_salary=450000.0,
        total_ctc=2250000.0,
        offer_date="2026-10-15",
        joining_date="2027-01-10",
        verification_status="Verified",
        offer_status="Accepted",
        file_path=pdf1_path,
        file_hash_sha256=pdf1_hash,
        file_type=".pdf",
        risk_score=0,
        risk_level="Low Risk",
        anomalies=[],
        risk_recommendation="Official verified offer issued directly by enterprise authorized credentials.",
        is_company_issued=True,
        verified_at=datetime.utcnow() - timedelta(days=20),
        verified_by_user_id=admin_user.id
    )

    # Offer 2: Verified Microsoft Offer -> Ananya Sharma
    pdf2_path = os.path.join(settings.UPLOAD_DIR, "OT-2026-000102_Official_Offer.pdf")
    generate_offer_pdf(
        candidate_name=cand_entities[1][0].full_name,
        company_name=comp_entities[1].name,
        job_title="Member Technical Staff - Cloud & AI",
        job_location="Hyderabad, India",
        fixed_salary=1950000.0,
        variable_salary=550000.0,
        total_ctc=2500000.0,
        currency="INR",
        offer_date="2026-10-28",
        joining_date="2027-02-01",
        offertrust_id="OT-2026-000102",
        output_path=pdf2_path
    )
    with open(pdf2_path, "rb") as f:
        pdf2_hash = compute_file_hash(f.read())

    offer2 = Offer(
        offertrust_id="OT-2026-000102",
        candidate_id=cand_entities[1][1].id,
        company_id=comp_entities[1].id,
        company_name_raw=comp_entities[1].name,
        job_title="Member Technical Staff - Cloud & AI",
        job_location="Hyderabad, India",
        fixed_salary=1950000.0,
        variable_salary=550000.0,
        total_ctc=2500000.0,
        offer_date="2026-10-28",
        joining_date="2027-02-01",
        verification_status="Verified",
        offer_status="Joined",
        file_path=pdf2_path,
        file_hash_sha256=pdf2_hash,
        file_type=".pdf",
        risk_score=5,
        risk_level="Low Risk",
        anomalies=[],
        risk_recommendation="Verified against official enterprise HR signature records.",
        is_company_issued=True,
        issued_by_hr_id=hr_profile.id,
        verified_at=datetime.utcnow() - timedelta(days=15),
        verified_by_user_id=admin_user.id
    )

    # Offer 3: Suspicious Fake HR Email Domain Scenario -> Rohit Kumar
    pdf3_path = os.path.join(settings.UPLOAD_DIR, "OT-2026-000103_Offer.pdf")
    generate_offer_pdf(
        candidate_name=cand_entities[2][0].full_name,
        company_name="Amazon Development Centre",
        job_title="Backend Systems Engineer",
        job_location="Remote / Bengaluru",
        fixed_salary=1600000.0,
        variable_salary=400000.0,
        total_ctc=2000000.0,
        currency="INR",
        offer_date="2026-11-05",
        joining_date="2027-01-20",
        offertrust_id="OT-2026-000103",
        output_path=pdf3_path
    )
    with open(pdf3_path, "rb") as f:
        pdf3_hash = compute_file_hash(f.read())

    offer3 = Offer(
        offertrust_id="OT-2026-000103",
        candidate_id=cand_entities[2][1].id,
        company_id=comp_entities[2].id,
        company_name_raw="Amazon Development Centre",
        job_title="Backend Systems Engineer",
        job_location="Remote / Bengaluru",
        fixed_salary=1600000.0,
        variable_salary=400000.0,
        total_ctc=2000000.0,
        offer_date="2026-11-05",
        joining_date="2027-01-20",
        verification_status="Pending Verification",
        offer_status="Offered",
        file_path=pdf3_path,
        file_hash_sha256=pdf3_hash,
        file_type=".pdf",
        risk_score=60,
        risk_level="High Risk",
        anomalies=[
            "HIGH RISK: Recruitment contact email 'amazon.recruiter.hire@gmail.com' uses an unverified public mailbox domain (gmail.com) instead of corporate enterprise domain.",
            "SUSPICIOUS: HR email domain does not align with registered enterprise domain 'amazon.com'."
        ],
        risk_recommendation="Require secondary evidence verification from the issuing company before approval.",
        ocr_extracted_data={"hr_email": "amazon.recruiter.hire@gmail.com", "company_name": "Amazon Development Centre"}
    )

    # Offer 4: Mathematical Salary Mismatch -> Sneha Patel
    pdf4_path = os.path.join(settings.UPLOAD_DIR, "OT-2026-000104_Offer.pdf")
    generate_offer_pdf(
        candidate_name=cand_entities[3][0].full_name,
        company_name="Flipkart Internet Pvt Ltd",
        job_title="Product Analyst",
        job_location="Bengaluru, India",
        fixed_salary=1200000.0,
        variable_salary=300000.0,
        total_ctc=2800000.0, # Gross mismatch!
        currency="INR",
        offer_date="2026-11-12",
        joining_date="2027-02-15",
        offertrust_id="OT-2026-000104",
        output_path=pdf4_path
    )
    with open(pdf4_path, "rb") as f:
        pdf4_hash = compute_file_hash(f.read())

    offer4 = Offer(
        offertrust_id="OT-2026-000104",
        candidate_id=cand_entities[3][1].id,
        company_id=comp_entities[3].id,
        company_name_raw="Flipkart Internet Pvt Ltd",
        job_title="Product Analyst",
        job_location="Bengaluru, India",
        fixed_salary=1200000.0,
        variable_salary=300000.0,
        total_ctc=2800000.0,
        offer_date="2026-11-12",
        joining_date="2027-02-15",
        verification_status="Under Investigation",
        offer_status="Offered",
        file_path=pdf4_path,
        file_hash_sha256=pdf4_hash,
        file_type=".pdf",
        risk_score=75,
        risk_level="Critical Risk",
        anomalies=[
            "MATHEMATICAL INCONSISTENCY: Fixed salary (1,200,000) + Variable salary (300,000) = 1,500,000, which differs from stated Total CTC (2,800,000) by 1,300,000.",
            "SUSPICIOUS: Discrepancy suggests potential manual tampering of Total CTC compensation figure."
        ],
        risk_recommendation="Recommend IMMEDIATE HOLD and manual forensic inspection. Multiple severe anomalies detected.",
        ocr_extracted_data={"total_ctc": 2800000.0, "fixed_salary": 1200000.0, "variable_salary": 300000.0}
    )

    # Offer 5: Duplicate Document Scenario -> Vikram Aditya (Uses exact same PDF hash as Offer 1)
    offer5 = Offer(
        offertrust_id="OT-2026-000105",
        candidate_id=cand_entities[4][1].id,
        company_id=comp_entities[0].id,
        company_name_raw=comp_entities[0].name,
        job_title="Software Development Engineer I",
        job_location="Bengaluru, India",
        fixed_salary=1800000.0,
        variable_salary=450000.0,
        total_ctc=2250000.0,
        offer_date="2026-11-18",
        joining_date="2027-01-10",
        verification_status="Rejected",
        offer_status="Declined",
        file_path=pdf1_path, # Duplicate!
        file_hash_sha256=pdf1_hash, # Duplicate!
        file_type=".pdf",
        risk_score=90,
        risk_level="Critical Risk",
        anomalies=[
            "CRITICAL: Exact duplicate document file hash found matching existing offer OT-2026-000101 assigned to another candidate (Arjun Mehta).",
            "FRAUD ALERT: Multi-candidate submission of identical cryptographically signed document."
        ],
        risk_recommendation="Recommend REJECTION and candidate compliance review. Direct document cloning detected.",
        verified_at=datetime.utcnow() - timedelta(days=2),
        verified_by_user_id=admin_user.id,
        verification_notes="Rejected due to cloned document hash matching Arjun Mehta's verified offer."
    )

    db.add_all([offer1, offer2, offer3, offer4, offer5])
    db.commit()

    # Add remaining offers for other candidates to make realistic total count
    roles_list = ["Full Stack Developer", "Data Engineer", "Frontend Specialist", "DevOps Engineer", "Security Analyst"]
    for idx, (u, cand) in enumerate(cand_entities[5:]):
        ot_id = f"OT-2026-00010{6+idx}"
        off = Offer(
            offertrust_id=ot_id,
            candidate_id=cand.id,
            company_id=comp_entities[idx % 4].id,
            company_name_raw=comp_entities[idx % 4].name,
            job_title=roles_list[idx % len(roles_list)],
            job_location="Bengaluru, India",
            fixed_salary=1100000.0 + (idx * 150000.0),
            variable_salary=200000.0 + (idx * 50000.0),
            total_ctc=1300000.0 + (idx * 200000.0),
            offer_date="2026-11-20",
            joining_date="2027-02-01",
            verification_status="Verified" if idx % 2 == 0 else "Pending Verification",
            offer_status="Offered" if idx % 2 != 0 else "Accepted",
            file_hash_sha256=f"hash_sample_{idx}_{ot_id}_sha256_mock_001",
            risk_score=10 if idx % 2 == 0 else 30,
            risk_level="Low Risk" if idx % 2 == 0 else "Moderate Risk",
            anomalies=[] if idx % 2 == 0 else ["Pending standard enterprise confirmation response."],
            risk_recommendation="Standard review in progress.",
            verified_at=datetime.utcnow() - timedelta(days=5) if idx % 2 == 0 else None
        )
        db.add(off)
    db.commit()

    # 4. Consent Records
    consent1 = ConsentRecord(
        candidate_id=cand_entities[0][1].id,
        hr_id=hr_profile.id,
        offer_id=offer1.id,
        purpose="Pre-employment background verification for Senior Engineer track",
        status="Approved",
        allow_company_name=True,
        allow_job_role=True,
        allow_total_ctc=True,
        allow_fixed_salary=False,
        allow_variable_salary=False,
        allow_offer_status=True,
        allow_joining_date=True,
        allow_document_preview=False,
        expires_at=datetime.utcnow() + timedelta(days=14)
    )
    consent2 = ConsentRecord(
        candidate_id=cand_entities[1][1].id,
        hr_id=hr_profile.id,
        offer_id=offer2.id,
        purpose="Verification for Microsoft Lateral Placement Program",
        status="Pending",
        allow_company_name=True,
        allow_job_role=True,
        allow_total_ctc=False,
        expires_at=datetime.utcnow() + timedelta(days=14)
    )
    db.add_all([consent1, consent2])
    db.commit()

    # 5. Fraud Reports
    rep1 = FraudReport(
        report_reference="REP-2026-000101",
        reporter_id=cand_entities[2][0].id, # Rohit
        reported_entity_name="Apex Recruits Group",
        reported_entity_type="company",
        category="Fake Offer Letter",
        description="Received an unsolicited offer letter demanding 5,000 INR security deposit for laptop courier. The domain used was apextech-recruitment.xyz.",
        incident_date="2026-11-04",
        status="Investigation",
        investigator_notes="Cross-referenced with registrar records; domain registered 3 days prior. Added to high alert."
    )
    rep2 = FraudReport(
        report_reference="REP-2026-000102",
        reporter_id=hr_user.id,
        reported_entity_name="Candidate Impersonator - Rahul Verma",
        reported_entity_type="candidate",
        category="Duplicate Document",
        description="Candidate produced an offer letter claiming to be from Microsoft with altered salary numbers.",
        incident_date="2026-11-14",
        status="Under Review",
        investigator_notes="Document forensic scan confirmed signature clipping artifact."
    )
    db.add_all([rep1, rep2])
    db.commit()

    # 6. Blacklist Entries & Appeals
    bl1 = BlacklistEntry(
        case_reference="BL-2026-000101",
        entity_name="ShadowApex Global Consultancy",
        entity_type="company",
        entity_identifier="apextech-recruitment.xyz",
        status="Blacklisted",
        decision_reason="Systematic issuance of fraudulent recruitment offer letters demanding advance security deposits.",
        verified_evidence_summary="14 verified victim complaints with bank transaction receipts totaling 70,000 INR; non-existent registration under Ministry of Corporate Affairs.",
        decision_authority="OfferTrust Central Integrity Directorate",
        decision_date=datetime.utcnow() - timedelta(days=10)
    )
    bl2 = BlacklistEntry(
        case_reference="BL-2026-000102",
        entity_name="CyberTech Staffing Solutions",
        entity_type="hr",
        entity_identifier="recruitment@cybertech-hiring.in",
        status="Appeal Under Review",
        decision_reason="Falsified HR credentials and issued unauthorized letters bearing Amazon logo.",
        verified_evidence_summary="Notice received from legal counsel representing Amazon India.",
        decision_authority="OfferTrust Central Integrity Directorate",
        decision_date=datetime.utcnow() - timedelta(days=5)
    )
    db.add_all([bl1, bl2])
    db.commit()

    appeal1 = BlacklistAppeal(
        appeal_reference="APL-2026-000101",
        blacklist_entry_id=bl2.id,
        appellant_email="legal@cybertech-hiring.in",
        appeal_reason="Our company was compromised by an unauthorized rogue third-party recruiter who has since been terminated. We have filed an official police complaint.",
        supporting_evidence="FIR copy #1289/2026 and internal disciplinary board findings document attached.",
        status="Under Review"
    )
    db.add(appeal1)
    db.commit()

    # 7. Audit Trail Logs (Chain of Hashes)
    logs = [
        ("GENESIS", "OfferTrust Verification Network Genesis Block Initiated", None, "system@offertrust.io", "System", "0001"),
        ("REGISTER", "Lead Integrity Director Sarah Jenkins provisioned with Admin Authority", admin_user.id, admin_user.email, "User", str(admin_user.id)),
        ("OFFER_ISSUED", "Official verified offer OT-2026-000101 issued to Arjun Mehta by Google", comp_user_google.id, comp_user_google.email, "Offer", "OT-2026-000101"),
        ("CONSENT_GRANT", "Candidate Arjun Mehta granted partial CTC consent to Microsoft HR", cand_entities[0][0].id, cand_entities[0][0].email, "ConsentRecord", str(consent1.id)),
        ("BLACKLIST_ADD", "Admin committed Blacklist case BL-2026-000101 against ShadowApex Global Consultancy", admin_user.id, admin_user.email, "BlacklistEntry", "BL-2026-000101")
    ]

    prev_h = "0" * 64
    for evt_type, desc, act_id, act_email, ent_type, ent_id in logs:
        ts = datetime.utcnow() - timedelta(hours=12)
        raw = f"{prev_h}:{act_id}:{act_email}:{evt_type}:{ent_type}:{ent_id}:{desc}:{ts.isoformat()}"
        cur_h = compute_file_hash(raw.encode('utf-8'))
        al = AuditLog(
            actor_id=act_id,
            actor_email=act_email,
            event_type=evt_type,
            entity_type=ent_type,
            entity_id=ent_id,
            action_description=desc,
            prev_hash=prev_h,
            event_hash=cur_h,
            timestamp=ts
        )
        db.add(al)
        prev_h = cur_h

    # 8. Notifications
    notes = [
        (cand_entities[0][0].id, "Welcome to OfferTrust!", "Your account is secured. You can now track and verify your offers.", "security"),
        (cand_entities[0][0].id, "Official Offer Received", "Google India has issued you verified offer OT-2026-000101.", "offer"),
        (hr_user.id, "Candidate Consent Approved", "Arjun Mehta has granted permission to review verified CTC for OT-2026-000101.", "consent"),
        (admin_user.id, "Security Alert", "Critical Duplicate Document submission flagged on OT-2026-000105.", "fraud"),
    ]
    for uid, title, msg, cat in notes:
        n = Notification(user_id=uid, title=title, message=msg, category=cat)
        db.add(n)

    db.commit()
    db.close()
    print("OfferTrust seed data populated successfully!")

if __name__ == "__main__":
    seed_database()
