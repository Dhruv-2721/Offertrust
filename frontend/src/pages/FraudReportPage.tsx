import React, { useState } from 'react';
import { api } from '../services/api';
import { AlertTriangle, Send, CheckCircle2 } from 'lucide-react';

export const FraudReportPage: React.FC = () => {
  const [entityName, setEntityName] = useState('');
  const [entityType, setEntityType] = useState('company');
  const [category, setCategory] = useState('Fake Offer Letter');
  const [relatedOfferId, setRelatedOfferId] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successRef, setSuccessRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessRef(null);
    try {
      const res = await api.submitFraudReport({
        reported_entity_name: entityName,
        reported_entity_type: entityType,
        category,
        related_offertrust_id: relatedOfferId || null,
        description
      });
      setSuccessRef(res.report_reference);
      setEntityName('');
      setDescription('');
      setRelatedOfferId('');
    } catch (err: any) {
      alert(err.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Whistleblower Fraud Reporting</h1>
        <p className="text-sm text-slate-500 mt-1">
          Report fraudulent recruiting outfits, fake HR impersonators, deposit demands, or forged compensation letters.
        </p>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm">
        {successRef ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <h3 className="font-bold text-lg text-emerald-900">Fraud Report Lodged Successfully</h3>
            <p className="text-xs text-emerald-700">
              Reference Case: <strong>{successRef}</strong>. Our Central Compliance Directorate will investigate.
            </p>
            <button
              onClick={() => setSuccessRef(null)}
              className="mt-3 px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold"
            >
              Submit Another Report
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-700">Reported Entity / Person Name</label>
                <input
                  type="text"
                  required
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder="e.g. Apex Recruitment Consultancy"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700">Entity Type</label>
                <select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="company">Company / Organization</option>
                  <option value="hr">HR Professional / Recruiter</option>
                  <option value="candidate">Candidate Impersonator</option>
                  <option value="offer">Specific Offer Document</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-slate-700">Report Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Fake Offer Letter">Fake Offer Letter</option>
                  <option value="Demanding Candidate Deposit">Demanding Advance Security Deposit</option>
                  <option value="Fake HR Identity">Fake HR Identity / Impersonation</option>
                  <option value="Duplicate Document">Cloned / Duplicate Document</option>
                  <option value="Mismatched Salary Claim">Mismatched Compensation</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700">Related OfferTrust ID (Optional)</label>
                <input
                  type="text"
                  value={relatedOfferId}
                  onChange={(e) => setRelatedOfferId(e.target.value)}
                  placeholder="e.g. OT-2026-000103"
                  className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700">Detailed Incident Description & Evidence</label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the recruitment fraud incident, suspicious emails, demanded payments, or domain spoofing..."
                className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-md transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <AlertTriangle className="h-4 w-4" />
                <span>{submitting ? 'Submitting Investigation...' : 'Submit Confidential Report'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
