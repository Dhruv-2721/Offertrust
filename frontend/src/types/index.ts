export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'candidate' | 'hr' | 'company' | 'placement_coordinator' | 'admin';
  profile?: any;
}

export interface Offer {
  id: number;
  offertrust_id: string;
  company_name: string;
  job_title: string;
  job_location?: string;
  employment_type?: string;
  currency?: string;
  fixed_salary?: number;
  variable_salary?: number;
  total_ctc?: number;
  compensation_masked?: boolean;
  benefits_summary?: string;
  offer_date?: string;
  joining_date?: string;
  expiry_date?: string;
  verification_status: 'Pending Verification' | 'Verified' | 'Rejected' | 'Expired' | 'Under Investigation';
  offer_status: 'Offered' | 'Accepted' | 'Declined' | 'Withdrawn' | 'Joined';
  risk_score?: number;
  risk_level?: string;
  anomalies?: string[];
  risk_recommendation?: string;
  file_hash_sha256?: string;
  file_path?: string;
  candidate_name?: string;
  candidate_email?: string;
  created_at?: string;
  verified_at?: string;
}

export interface ConsentRecord {
  id: number;
  offer_id: number;
  offertrust_id: string;
  candidate_name: string;
  candidate_email?: string;
  hr_name: string;
  hr_email: string;
  hr_company: string;
  purpose: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Revoked' | 'Expired';
  allow_company_name: boolean;
  allow_job_role: boolean;
  allow_total_ctc: boolean;
  allow_fixed_salary: boolean;
  allow_variable_salary: boolean;
  allow_offer_status: boolean;
  allow_joining_date: boolean;
  allow_document_preview: boolean;
  created_at: string;
  expires_at?: string;
}

export interface FraudReport {
  id: number;
  report_reference: string;
  reporter_name: string;
  reported_entity_name: string;
  reported_entity_type: string;
  category: string;
  description: string;
  related_offertrust_id?: string;
  incident_date?: string;
  status: string;
  investigator_notes?: string;
  created_at: string;
}

export interface BlacklistEntry {
  id: number;
  case_reference: string;
  entity_name: string;
  entity_type: string;
  entity_identifier?: string;
  status: string;
  decision_reason: string;
  verified_evidence_summary: string;
  decision_authority: string;
  decision_date: string;
}

export interface AuditLog {
  id: number;
  actor_id?: number;
  actor_email: string;
  event_type: string;
  entity_type?: string;
  entity_id?: string;
  action_description: string;
  prev_hash: string;
  event_hash: string;
  timestamp: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  category: string;
  link_url?: string;
  is_read: boolean;
  created_at: string;
}
