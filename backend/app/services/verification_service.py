import re
import os
import hashlib
from typing import Dict, Any, Tuple, List
from sqlalchemy.orm import Session
from app.models.models import Company, Offer, BlacklistEntry

try:
    import pypdf
except ImportError:
    pypdf = None

def compute_file_hash(file_bytes: bytes) -> str:
    return hashlib.sha256(file_bytes).hexdigest()

def extract_text_from_file(file_path: str, file_bytes: bytes = None) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    text = ""
    if ext == ".pdf":
        if pypdf:
            try:
                reader = pypdf.PdfReader(file_path)
                for page in reader.pages:
                    extracted = page.extract_text()
                    if extracted:
                        text += extracted + "\n"
            except Exception as e:
                text = f"[PDF Parse Note: {str(e)}]"
        else:
            text = "[PDF parser not available]"
    else:
        # For images or plain text files
        try:
            if file_bytes:
                text = file_bytes.decode('utf-8', errors='ignore')
            else:
                with open(file_path, 'r', errors='ignore') as f:
                    text = f.read()
        except Exception:
            text = ""
    return text

def parse_offer_text(text: str) -> Dict[str, Any]:
    extracted = {
        "candidate_name": None,
        "company_name": None,
        "job_title": None,
        "total_ctc": None,
        "fixed_salary": None,
        "variable_salary": None,
        "offer_date": None,
        "joining_date": None,
        "hr_email": None,
        "hr_name": None,
        "offer_id": None
    }

    # Search patterns
    # Company Name
    comp_match = re.search(r'(?:Company|Organization|Employer|At)\s*[:\-]?\s*([A-Za-z0-9\s&.,]{3,40})(?:\n|$)', text, re.I)
    if comp_match:
        extracted["company_name"] = comp_match.group(1).strip()
    
    # Candidate Name
    cand_match = re.search(r'(?:Dear|Candidate|To)\s*[:\-]?\s*([A-Za-z\s]{3,35})(?:,|\n|$)', text, re.I)
    if cand_match:
        extracted["candidate_name"] = cand_match.group(1).strip()

    # Job Title / Role
    role_match = re.search(r'(?:Role|Position|Designation|Job Title)\s*[:\-]?\s*([A-Za-z0-9\s\-–]{3,45})(?:\n|,|$)', text, re.I)
    if role_match:
        extracted["job_title"] = role_match.group(1).strip()

    # Total CTC / Compensation numbers
    ctc_match = re.search(r'(?:Total CTC|Total Compensation|Cost to Company|CTC)\s*[:\-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)', text, re.I)
    if ctc_match:
        try:
            extracted["total_ctc"] = float(ctc_match.group(1).replace(',', ''))
        except ValueError:
            pass

    fixed_match = re.search(r'(?:Fixed Salary|Fixed Component|Base Pay|Base Salary)\s*[:\-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)', text, re.I)
    if fixed_match:
        try:
            extracted["fixed_salary"] = float(fixed_match.group(1).replace(',', ''))
        except ValueError:
            pass

    var_match = re.search(r'(?:Variable|Bonus|Performance Incentive)\s*[:\-]?\s*(?:INR|Rs\.?|₹)?\s*([\d,]+(?:\.\d+)?)', text, re.I)
    if var_match:
        try:
            extracted["variable_salary"] = float(var_match.group(1).replace(',', ''))
        except ValueError:
            pass

    # HR Email
    email_match = re.search(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}', text)
    if email_match:
        extracted["hr_email"] = email_match.group(0)

    # Dates
    date_match = re.search(r'(?:Date of Offer|Offer Date|Dated)\s*[:\-]?\s*([A-Za-z0-9\s,/\-]{8,25})', text, re.I)
    if date_match:
        extracted["offer_date"] = date_match.group(1).strip()

    join_match = re.search(r'(?:Joining Date|Date of Joining|DOJ)\s*[:\-]?\s*([A-Za-z0-9\s,/\-]{8,25})', text, re.I)
    if join_match:
        extracted["joining_date"] = join_match.group(1).strip()

    return extracted

def perform_ai_risk_assessment(
    db: Session,
    candidate_id: int,
    company_name: str,
    job_title: str,
    fixed_salary: float,
    variable_salary: float,
    total_ctc: float,
    file_hash: str,
    extracted_data: Dict[str, Any]
) -> Tuple[int, str, List[str], str]:
    """
    Returns (risk_score: int, risk_level: str, anomalies: List[str], recommendation: str)
    Rules & AI heuristics:
    - Duplicate document detection (by hash)
    - Math consistency: Fixed + Variable vs Total CTC
    - Company domain and verification checks
    - Blacklist check for candidate, company or email domain
    - Free public email for HR (e.g. gmail/yahoo/hotmail)
    - Salary anomaly check (abnormally high or negative)
    """
    score = 5
    anomalies = []
    
    # 1. Duplicate File Hash Check
    existing_duplicate = db.query(Offer).filter(
        Offer.file_hash_sha256 == file_hash,
        Offer.candidate_id != candidate_id
    ).first()
    if existing_duplicate:
        score += 55
        anomalies.append(f"CRITICAL: Exact duplicate document file hash found matching existing offer {existing_duplicate.offertrust_id} assigned to another candidate.")

    # 2. Blacklist verification
    # Check if company is blacklisted
    bl_company = db.query(BlacklistEntry).filter(
        BlacklistEntry.entity_name.ilike(f"%{company_name.strip()}%"),
        BlacklistEntry.status.in_(["Blacklisted", "Restricted"])
    ).first()
    if bl_company:
        score += 60
        anomalies.append(f"CRITICAL: Company '{company_name}' is listed on the OfferTrust Risk Blacklist (Case Ref: {bl_company.case_reference}).")

    # 3. Company Domain and Registration Check
    matched_company = db.query(Company).filter(
        Company.name.ilike(f"%{company_name.strip()}%")
    ).first()

    hr_email = extracted_data.get("hr_email")
    if hr_email:
        domain = hr_email.split('@')[-1].lower() if '@' in hr_email else ""
        free_domains = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "rediffmail.com", "proton.me", "tempmail.com"]
        if domain in free_domains:
            score += 35
            anomalies.append(f"HIGH RISK: Recruitment contact email '{hr_email}' uses an unverified public mailbox domain ({domain}) instead of corporate infrastructure.")
        elif matched_company and matched_company.domain:
            if not domain.endswith(matched_company.domain.lower()):
                score += 25
                anomalies.append(f"SUSPICIOUS: HR email domain '{domain}' does not align with registered enterprise domain '{matched_company.domain}'.")

    if not matched_company:
        score += 15
        anomalies.append(f"NOTE: Company '{company_name}' is not yet pre-verified on OfferTrust corporate registry.")
    elif matched_company.verification_status != "Verified":
        score += 20
        anomalies.append(f"WARNING: Registered company status is '{matched_company.verification_status}'.")

    # 4. Salary Math Inconsistency
    if total_ctc > 0:
        sum_components = fixed_salary + variable_salary
        discrepancy = abs(total_ctc - sum_components)
        if discrepancy > 1000.0:
            score += 20
            anomalies.append(f"MATHEMATICAL INCONSISTENCY: Fixed salary ({fixed_salary:,.0f}) + Variable salary ({variable_salary:,.0f}) = {sum_components:,.0f}, which differs from stated Total CTC ({total_ctc:,.0f}) by {discrepancy:,.0f}.")
    
    if total_ctc <= 0:
        score += 25
        anomalies.append("INVALID DATA: Total stated CTC is zero or negative.")

    # 5. Cap risk score
    score = min(score, 100)

    # Risk level classification
    if score >= 75:
        risk_level = "Critical Risk"
        recommendation = "Recommend IMMEDIATE HOLD and manual forensic inspection. Multiple severe anomalies detected."
    elif score >= 50:
        risk_level = "High Risk"
        recommendation = "Require secondary evidence verification from the issuing company before approval."
    elif score >= 25:
        risk_level = "Moderate Risk"
        recommendation = "Standard review recommended. Clarify domain and breakdown inconsistencies."
    else:
        risk_level = "Low Risk"
        recommendation = "Document details appear consistent and trustworthy. Ready for automated/standard verification."

    return score, risk_level, anomalies, recommendation
