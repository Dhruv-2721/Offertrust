# OfferTrust — A Transparent and Verified Recruitment Offer Portal

> **"Verify Offers. Protect Trust. Empower Careers."**

OfferTrust is a modern full-stack web application designed to eliminate fake offer letters, fraudulent compensation claims, duplicate offers, and hiring disputes through cryptographic sealing, OCR data extraction, AI risk analysis, and candidate-controlled privacy.

---

## Architecture Overview

```
                      +---------------------------------------+
                      |       OfferTrust Web Platform        |
                      |   React 18 + TypeScript + Vite        |
                      |   Tailwind CSS + Lucide + Recharts    |
                      +-------------------+-------------------+
                                          |
                                   REST / JSON APIs
                                          |
                      +-------------------+-------------------+
                      |      FastAPI Backend Engine           |
                      |   Python 3.10 + SQLAlchemy + PyPDF   |
                      +-------------------+-------------------+
                                          |
        +------------------+--------------+-------------+------------------+
        |                  |                            |                  |
+-------v-------+  +-------v--------+           +-------v--------+  +-------v--------+
| Cryptographic |  | AI Risk Engine |           | Candidate Gate |  | Evidence-Based |
| SHA-256 Ledger|  | & Anomaly OCR  |           | Granular Priv. |  | Blacklist & Blk|
+---------------+  +----------------+           +----------------+  +----------------+
```

---

## 5 Distinct User Roles & Pre-Seeded Hackathon Accounts

In development/demo mode, 1-click role logins are directly available on the login page:

| Role | Pre-Seeded Email | Password | Primary Capabilities |
| :--- | :--- | :--- | :--- |
| **Candidate** | `arjun.mehta@gmail.com` | `candidate123` | Upload offers, track verification, manage granular HR consent, audit log |
| **HR Recruiter** | `priya.verma@microsoft.com` | `hr123` | Search verified offers, request candidate consent, issue official offers |
| **Company** | `recruiting@google.com` | `company123` | Issue official cryptographic offers, track acceptance, recruitment analytics |
| **Placement Officer** | `coordinator@nitk.edu` | `coord123` | Privacy-preserving placement stats, salary bands, partner validation |
| **Integrity Admin** | `admin@offertrust.io` | `admin123` | Audit verification queue, handle fraud investigations, manage blacklist |

---

## Key Features & Verified Workflows

1. **Offer Letter Upload & OCR Extraction**
   - Automatically extracts company name, candidate designation, and compensation figures from PDFs/Images.
   - Computes a SHA-256 fingerprint for document immutability.

2. **AI-Assisted Fraud & Risk Assessment**
   - Scans for math discrepancies between Base, Variable, and Total CTC.
   - Detects public free email mailboxes (`@gmail.com`, `@yahoo.com`) used by recruiters.
   - Flags cross-candidate duplicate document hashes.
   - Checks issuing entities against the OfferTrust risk blacklist.

3. **Candidate-Controlled Privacy & Consent Gate**
   - Recruiters and external background check agencies cannot see candidate salaries without explicit consent.
   - Granular controls: Allow Total CTC, Base Pay, Variable, or Document inspection.

4. **Public Offer Verification Portal**
   - Anyone scanning a document QR code or querying an Offer ID (e.g. `OT-2026-000101`) can authenticate its validity.
   - Preserves zero-knowledge privacy: never exposes candidate PII or confidential salaries publicly.

5. **Evidence-Based Blacklist & Whistleblower Reports**
   - Candidate and recruiter fraud reporting with evidence logs.
   - Administrative review with formal appeal workflows.

6. **Tamper-Evident Audit Trail**
   - Blockchain-inspired hash chaining (`prev_hash` $\to$ `event_hash`) for every sensitive platform action.

---

## Running the Application

### 1. Backend Server (FastAPI)
```bash
cd backend
# Set python path to backend root
$env:PYTHONPATH = (Get-Location).Path
# Run server
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
- API Documentation (Swagger): `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

### 2. Frontend Application (React + Vite)
```bash
cd frontend
# Node path (or standard node if installed globally)
node node_modules\vite\bin\vite.js --port 5173 --host
```
- Web Application: `http://localhost:5173`
- Direct Public Verification: `http://localhost:5173/verify/OT-2026-000101`

*Note: The FastAPI backend also serves the pre-built React production bundle at `http://localhost:8000/` automatically.*
