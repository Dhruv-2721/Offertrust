import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { ConsentRecord, AuditLog } from '../types';
import { Lock, CheckCircle2, XCircle, ShieldAlert, Clock, History, AlertCircle } from 'lucide-react';

export const CandidateConsentPage: React.FC = () => {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConsents = async () => {
    try {
      const data = await api.getConsents();
      setConsents(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConsents();
  }, []);

  const handleUpdate = async (consentId: number, status: string, customPerms?: any) => {
    try {
      await api.updateConsent(consentId, {
        status,
        ...customPerms
      });
      await loadConsents();
    } catch (e: any) {
      alert('Error updating consent: ' + e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Consent Management Center</h1>
        <p className="text-sm text-slate-500 mt-1">
          Granular privacy control: Decide exactly which recruiter or company can inspect your verified compensation details.
        </p>
      </div>

      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex items-start space-x-3 text-xs text-sky-800">
        <Lock className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold">Zero-Knowledge Compensation Privacy:</strong> By default, recruiters and background check agencies can only verify that an offer exists and is authentic. Your exact salary, base pay, and bonuses are strictly concealed until you explicitly grant consent below.
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Access Requests Ledger</h2>
          <p className="text-xs text-slate-500">Review pending and active permission requests from prospective employers</p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading consent records...</div>
        ) : consents.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No pending or past HR access requests found.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {consents.map(c => (
              <div key={c.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-sm text-slate-900">{c.hr_company}</span>
                    <span className="text-xs text-slate-400">({c.hr_name} &bull; {c.hr_email})</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      c.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                      c.status === 'Rejected' ? 'bg-rose-100 text-rose-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {c.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">Purpose:</strong> "{c.purpose}" &bull; Related Offer: <span className="font-mono text-sky-600 font-semibold">{c.offertrust_id}</span>
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                    <span className={`px-2 py-0.5 rounded border ${c.allow_total_ctc ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      Total CTC: {c.allow_total_ctc ? 'Permitted' : 'Hidden'}
                    </span>
                    <span className={`px-2 py-0.5 rounded border ${c.allow_fixed_salary ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      Fixed Base: {c.allow_fixed_salary ? 'Permitted' : 'Hidden'}
                    </span>
                    <span className={`px-2 py-0.5 rounded border ${c.allow_document_preview ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      Document File: {c.allow_document_preview ? 'Permitted' : 'Hidden'}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center space-x-2 shrink-0">
                  {c.status === 'Pending' ? (
                    <>
                      <button
                        onClick={() => handleUpdate(c.id, 'Approved', { allow_total_ctc: true, allow_fixed_salary: true })}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                      >
                        Grant Full Access
                      </button>
                      <button
                        onClick={() => handleUpdate(c.id, 'Approved', { allow_total_ctc: true, allow_fixed_salary: false })}
                        className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-xs font-semibold transition-all"
                      >
                        Total CTC Only
                      </button>
                      <button
                        onClick={() => handleUpdate(c.id, 'Rejected')}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all"
                      >
                        Decline
                      </button>
                    </>
                  ) : c.status === 'Approved' ? (
                    <button
                      onClick={() => handleUpdate(c.id, 'Revoked')}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all"
                    >
                      Revoke Permission
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 italic">No further actions</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const CandidateAuditPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAuditLogs().then(setLogs).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Personal Audit Trail</h1>
        <p className="text-sm text-slate-500 mt-1">
          Cryptographically hashed chronological log of all interactions, document uploads, and HR accesses to your records.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Append-Only Event Ledger</h2>
          <p className="text-xs text-slate-500">Each event is hashed with the previous record to guarantee tamper-evidence</p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading audit records...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Timestamp</th>
                  <th className="py-3 px-5">Event Type</th>
                  <th className="py-3 px-5">Action Description</th>
                  <th className="py-3 px-5">Hash Fingerprint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map(l => (
                  <tr key={l.id} className="hover:bg-slate-50/60 font-mono text-[11px]">
                    <td className="py-3 px-5 text-slate-500 font-sans">{l.timestamp}</td>
                    <td className="py-3 px-5 font-sans font-bold text-sky-700">{l.event_type}</td>
                    <td className="py-3 px-5 text-slate-800 font-sans">{l.action_description}</td>
                    <td className="py-3 px-5 text-slate-400 truncate max-w-xs">{l.event_hash}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
