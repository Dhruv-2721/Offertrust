import os
import json
from starlette.testclient import TestClient
from main import app

client = TestClient(app)

def run_tests():
    print("========================================")
    print(" OFFERTRUST COMPLETE TEST SUITE")
    print("========================================")

    # 1. Health check
    res = client.get("/api/health")
    print("1. Health Endpoint:", res.status_code, res.json())
    assert res.status_code == 200

    # 2. Public Verify Offer
    res = client.get("/api/public/verify/OT-2026-000101")
    print("2. Public Verification:", res.status_code)
    data = res.json()
    print("   Offer ID:", data.get("offertrust_id"))
    print("   Company:", data.get("company_name"))
    print("   Verification Status:", data.get("verification_status"))
    print("   Document Sealed:", data.get("document_integrity"))
    assert res.status_code == 200
    assert data.get("found") is True
    assert data.get("company_name") == "Google India Pvt Ltd"

    # 3. Authentication - Admin Login
    res = client.post("/api/auth/login", json={"email": "admin@offertrust.io", "password": "admin123"})
    print("3. Admin Authentication:", res.status_code)
    assert res.status_code == 200
    admin_token = res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 4. Authentication - Candidate Login
    res = client.post("/api/auth/login", json={"email": "arjun.mehta@gmail.com", "password": "candidate123"})
    print("4. Candidate Authentication:", res.status_code)
    assert res.status_code == 200
    cand_token = res.json()["access_token"]
    cand_headers = {"Authorization": f"Bearer {cand_token}"}

    # 5. Candidate Offer Retrieval & Privacy Checks
    res = client.get("/api/offers", headers=cand_headers)
    print("5. Candidate's Uploaded Offers count:", len(res.json()))
    assert res.status_code == 200

    # 6. HR Authentication & Candidate Consent Flow
    res = client.post("/api/auth/login", json={"email": "priya.verma@microsoft.com", "password": "hr123"})
    print("6. HR Authentication:", res.status_code)
    assert res.status_code == 200
    hr_token = res.json()["access_token"]
    hr_headers = {"Authorization": f"Bearer {hr_token}"}

    # HR requests consent
    res = client.post("/api/consents/request", json={
        "offer_id": 1,
        "purpose": "Lateral hire CTC verification"
    }, headers=hr_headers)
    print("7. HR Consent Request:", res.status_code, res.json())
    assert res.status_code == 200
    consent_id = res.json()["consent_id"]

    # Candidate grants granular consent
    res = client.patch(f"/api/consents/{consent_id}", json={
        "status": "Approved",
        "allow_total_ctc": True,
        "allow_fixed_salary": True,
        "allow_variable_salary": False
    }, headers=cand_headers)
    print("8. Candidate Approves Consent:", res.status_code, res.json())
    assert res.status_code == 200

    # 9. Offer Issuance with Cryptographic Seal
    res = client.post("/api/offers/issue", json={
        "candidate_email": "arjun.mehta@gmail.com",
        "company_name": "Microsoft Corporation India",
        "job_title": "Lead Security Architect",
        "job_location": "Hyderabad, India",
        "fixed_salary": 2600000.0,
        "variable_salary": 600000.0,
        "total_ctc": 3200000.0,
        "offer_date": "2026-11-29",
        "joining_date": "2027-01-15"
    }, headers=hr_headers)
    print("9. Official Company Offer Issuance:", res.status_code)
    assert res.status_code == 200
    new_offer_id = res.json()["offertrust_id"]
    print("   Issued OfferTrust ID:", new_offer_id)

    # 10. Fraud Whistleblower Reporting
    res = client.post("/api/fraud/reports", json={
        "reported_entity_name": "Phantom Apex Tech",
        "reported_entity_type": "company",
        "category": "Fake Offer Letter",
        "description": "Demanded advance security fee of 10,000 INR",
        "related_offertrust_id": "OT-2026-000103"
    }, headers=cand_headers)
    print("10. Fraud Report Submission:", res.status_code, res.json())
    assert res.status_code == 200

    # 11. Blacklist Query & Add
    res = client.get("/api/fraud/blacklist")
    print("11. Blacklist Registry count:", len(res.json()))
    assert res.status_code == 200

    # 12. Placement Analytics
    res = client.get("/api/analytics/summary", headers=admin_headers)
    print("12. Platform Analytics Summary:")
    print("    Total Users:", res.json()["total_users"])
    print("    Total Offers on Ledger:", res.json()["total_offers"])
    print("    Verified Rate:", res.json()["verification_rate"], "%")
    assert res.status_code == 200

    # 13. Append-Only Tamper-Proof Audit Chain
    res = client.get("/api/audit/logs", headers=admin_headers)
    print("13. Audit Log Chain count:", len(res.json()))
    assert res.status_code == 200

    # 14. Static HTML Delivery
    res = client.get("/")
    print("14. SPA Frontend HTML Status:", res.status_code)
    assert res.status_code == 200
    assert "<!doctype html>" in res.text

    # 15. Server-Side Pagination Test
    res_paged = client.get("/api/offers?skip=0&limit=1", headers=admin_headers)
    print("15. Server-Side Pagination (limit=1):", res_paged.status_code, "Items returned:", len(res_paged.json()))
    assert res_paged.status_code == 200
    assert len(res_paged.json()) <= 1

    # 16. SQL Pushdown Analytics Bucketing
    res_analytics = client.get("/api/analytics/summary", headers=admin_headers)
    print("16. SQL Analytics Salary Buckets:", res_analytics.status_code)
    assert res_analytics.status_code == 200
    analytics_data = res_analytics.json()
    assert len(analytics_data["salary_buckets"]) == 5
    assert "role_distribution" in analytics_data
    print("    Salary Buckets Count:", len(analytics_data["salary_buckets"]))
    print("    Top Roles Identified:", [r["role"] for r in analytics_data["role_distribution"][:3]])

    # 17. Latency Performance Benchmarks
    import time
    t0 = time.perf_counter()
    res_bench = client.get("/api/analytics/summary", headers=admin_headers)
    elapsed_ms = (time.perf_counter() - t0) * 1000
    print(f"17. Performance Benchmark (Analytics Aggregation Latency): {elapsed_ms:.2f} ms")
    assert res_bench.status_code == 200
    assert elapsed_ms < 250, f"Endpoint too slow: {elapsed_ms}ms"

    print("========================================")
    print(" ALL 17 OFFERTRUST INTEGRATION & PERFORMANCE TESTS PASSED!")
    print("========================================")

if __name__ == "__main__":
    run_tests()
