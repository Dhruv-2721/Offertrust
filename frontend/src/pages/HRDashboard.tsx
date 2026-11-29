import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';
import { Offer, ConsentRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  Sparkles, 
  FileCheck2, 
  Lock, 
  CheckCircle2, 
  AlertTriangle, 
  ExternalLink,
  PlusCircle,
  Building2,
  DollarSign,
  ArrowRight,
  Filter
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export const HRDashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Issue Offer Form
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [candEmail, setCandEmail] = useState('');
  const [candName, setCandName] = useState('');
  const [jobTitle, setJobTitle] = useState('Senior Software Engineer');
  const [loc, setLoc] = useState('Bengaluru, India');
  const [totalCtc, setTotalCtc] = useState('2400000');
  const [fixedSalary, setFixedSalary] = useState('2000000');
  const [variableSalary, setVariableSalary] = useState('400000');
  const [issuing, setIssuing] = useState(false);
  const [issueResult, setIssueResult] = useState<any>(null);

  // Consent Request
  const [selectedOfferForConsent, setSelectedOfferForConsent] = useState<Offer | null>(null);
  const [consentPurpose, setConsentPurpose] = useState('Background verification for lateral hire compensation benchmark');
  const [requestingConsent, setRequestingConsent] = useState(false);

  // Open modal automatically if navigating to /hr/issue
  useEffect(() => {
    if (location.pathname === '/hr/issue') {
      setShowIssueModal(true);
      setIssueResult(null);
    }
  }, [location.pathname]);

  const loadData = async () => {
    try {
      const [o, c] = await Promise.all([api.getOffers(), api.getConsents()]);
      setOffers(o);
      setConsents(c);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssuing(true);
    setIssueResult(null);
    try {
      const res = await api.issueOffer({
        candidate_email: candEmail,
        candidate_name: candName,
        company_name: user?.profile?.company_name || 'Microsoft Corporation India',
        job_title: jobTitle,
        job_location: loc,
        fixed_salary: parseFloat(fixedSalary),
        variable_salary: parseFloat(variableSalary),
        total_ctc: parseFloat(totalCtc)
      });
      setIssueResult(res);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to issue offer');
    } finally {
      setIssuing(false);
    }
  };

  const handleConsentRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOfferForConsent) return;
    setRequestingConsent(true);
    try {
      await api.requestConsent(selectedOfferForConsent.id, consentPurpose);
      alert('Consent request dispatched to candidate!');
      setSelectedOfferForConsent(null);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Consent request failed');
    } finally {
      setRequestingConsent(false);
    }
  };

  // Determine section view based on route
  const isVerifyView = location.pathname === '/hr/verify';
  const isOffersView = location.pathname === '/hr/offers';

  // Memoized filtered offers based on search query or view
  const filteredOffers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return offers.filter(o => {
      const matchesSearch = !q ||
        o.offertrust_id.toLowerCase().includes(q) ||
        o.company_name.toLowerCase().includes(q) ||
        o.job_title.toLowerCase().includes(q);
      
      if (isOffersView) {
        return matchesSearch && o.company_name.toLowerCase().includes((user?.profile?.company_name || 'microsoft').toLowerCase());
      }
      return matchesSearch;
    });
  }, [offers, searchQuery, isOffersView, user?.profile?.company_name]);

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isVerifyView ? 'Verify Candidates' : isOffersView ? 'Company Offers Ledger' : 'HR & Talent Acquisition Portal'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Signed in as <strong>{user?.full_name}</strong> &bull; {user?.profile?.company_name || 'Verified Talent Partner'}
          </p>
        </div>
        <button
          onClick={() => {
            setShowIssueModal(true);
            setIssueResult(null);
          }}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-md shadow-sky-600/20 text-sm font-semibold transition-all"
        >
          <Sparkles className="h-4 w-4" />
          <span>Issue Verified Offer</span>
        </button>
      </div>

      {/* Metrics Row (always visible or in dashboard view) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase">Offers in Pipeline</span>
          <div className="text-2xl font-bold text-slate-900 mt-2">{offers.length}</div>
          <div className="text-xs text-slate-400 mt-1">Accessible for verification</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-emerald-600 uppercase">Verified Records</span>
          <div className="text-2xl font-bold text-emerald-600 mt-2">
            {offers.filter(o => o.verification_status === 'Verified').length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Authentic corporate seals</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-indigo-600 uppercase">Consent Approved</span>
          <div className="text-2xl font-bold text-indigo-600 mt-2">
            {consents.filter(c => c.status === 'Approved').length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Salary access unlocked</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-rose-600 uppercase">Flagged Suspicious</span>
          <div className="text-2xl font-bold text-rose-600 mt-2">
            {offers.filter(o => (o.risk_score || 0) > 40).length}
          </div>
          <div className="text-xs text-slate-400 mt-1">High anomaly score</div>
        </div>
      </div>

      {/* Candidate Search & Verification Console */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isVerifyView ? 'Candidate Search & Verification Console' : isOffersView ? 'Enterprise Issued Offers' : 'Pre-Employment Offer Verification Console'}
            </h2>
            <p className="text-xs text-slate-500">Query verified records or request candidate consent to view compensation breakdown</p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate or offer ID..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">OfferTrust ID</th>
                <th className="py-3.5 px-5">Issuing Company & Role</th>
                <th className="py-3.5 px-5">Verification Integrity</th>
                <th className="py-3.5 px-5">Compensation (CTC)</th>
                <th className="py-3.5 px-5">Consent Permission</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOffers.map(o => {
                const consent = consents.find(c => c.offer_id === o.id);
                const hasConsent = consent && consent.status === 'Approved';

                return (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5 font-mono font-medium text-sky-600">
                      <a href={`/verify/${o.offertrust_id}`} target="_blank" rel="noreferrer" className="hover:underline flex items-center space-x-1">
                        <span>{o.offertrust_id}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900">{o.company_name}</div>
                      <div className="text-slate-500 text-[11px]">{o.job_title}</div>
                    </td>
                    <td className="py-4 px-5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold text-[11px] ${
                        o.verification_status === 'Verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {o.verification_status}
                      </span>
                    </td>
                    <td className="py-4 px-5 font-semibold">
                      {hasConsent && o.total_ctc ? (
                        <span className="text-emerald-700">₹{(o.total_ctc / 100000).toFixed(2)} LPA (Authorized)</span>
                      ) : (
                        <span className="text-slate-400 flex items-center space-x-1">
                          <Lock className="h-3 w-3" />
                          <span>Confidential (Consent Required)</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      {consent ? (
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          consent.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                          consent.status === 'Rejected' ? 'bg-rose-100 text-rose-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {consent.status}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not Requested</span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right space-x-2">
                      {!hasConsent ? (
                        <button
                          onClick={() => setSelectedOfferForConsent(o)}
                          className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-lg font-semibold text-xs transition-colors"
                        >
                          Request Consent
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600">Access Granted</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compensation Comparison Visualization */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h3 className="font-bold text-base text-slate-900 mb-1">Market Compensation Benchmarks</h3>
        <p className="text-xs text-slate-500 mb-6">Aggregate verified CTC trends across market technology roles</p>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[
              { role: 'SDE-I', avgLPA: 18.5, maxLPA: 24.0 },
              { role: 'Cloud Engineer', avgLPA: 21.0, maxLPA: 27.5 },
              { role: 'Data Scientist', avgLPA: 19.5, maxLPA: 26.0 },
              { role: 'Product Analyst', avgLPA: 15.0, maxLPA: 19.0 },
              { role: 'DevOps Lead', avgLPA: 25.0, maxLPA: 32.0 },
            ]}>
              <XAxis dataKey="role" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} unit=" LPA" />
              <Tooltip />
              <Bar dataKey="avgLPA" name="Average Verified CTC (LPA)" fill="#0284C7" radius={[4, 4, 0, 0]} />
              <Bar dataKey="maxLPA" name="Top 90th Percentile (LPA)" fill="#818CF8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Issue Official Offer Modal */}
      {showIssueModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-lg text-slate-900 mb-1">Issue Cryptographically Sealed Offer</h3>
            <p className="text-xs text-slate-500 mb-4">
              Direct enterprise issuance automatically registers with OfferTrust and embeds a public verification QR seal.
            </p>

            {issueResult ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs">
                  <span className="font-bold text-sm block mb-1">Offer Issued & Sealed!</span>
                  <p>OfferTrust ID: <strong>{issueResult.offertrust_id}</strong></p>
                  <p className="mt-1">Cryptographic PDF generated with embedded verification seal.</p>
                </div>
                <div className="flex justify-end space-x-2">
                  <a
                    href={`/api/offers/download/${issueResult.offertrust_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
                  >
                    Download Generated Offer PDF
                  </a>
                  <button
                    onClick={() => setShowIssueModal(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleIssueSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700">Candidate Full Name</label>
                  <input
                    type="text"
                    required
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                    placeholder="e.g. Arjun Mehta"
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Candidate Email</label>
                  <input
                    type="email"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    placeholder="arjun.mehta@gmail.com"
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700">Job Role</label>
                    <input
                      type="text"
                      required
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Location</label>
                    <input
                      type="text"
                      required
                      value={loc}
                      onChange={(e) => setLoc(e.target.value)}
                      className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-semibold text-slate-700">Total CTC (INR)</label>
                    <input
                      type="number"
                      required
                      value={totalCtc}
                      onChange={(e) => setTotalCtc(e.target.value)}
                      className="w-full mt-1 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Fixed Base</label>
                    <input
                      type="number"
                      required
                      value={fixedSalary}
                      onChange={(e) => setFixedSalary(e.target.value)}
                      className="w-full mt-1 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Variable Bonus</label>
                    <input
                      type="number"
                      required
                      value={variableSalary}
                      onChange={(e) => setVariableSalary(e.target.value)}
                      className="w-full mt-1 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowIssueModal(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={issuing}
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold disabled:opacity-50"
                  >
                    {issuing ? 'Generating Sealed PDF...' : 'Issue & Sign Offer'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Consent Request Modal */}
      {selectedOfferForConsent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-base text-slate-900 mb-1">Request Compensation Consent</h3>
            <p className="text-xs text-slate-500 mb-4">
              State the recruitment purpose to candidate for accessing verified compensation on <strong>{selectedOfferForConsent.offertrust_id}</strong>.
            </p>

            <form onSubmit={handleConsentRequest} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Purpose of Verification</label>
                <textarea
                  required
                  rows={3}
                  value={consentPurpose}
                  onChange={(e) => setConsentPurpose(e.target.value)}
                  className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOfferForConsent(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requestingConsent}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold disabled:opacity-50"
                >
                  {requestingConsent ? 'Sending...' : 'Dispatch Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
