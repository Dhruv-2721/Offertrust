import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Offer, ConsentRecord } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, 
  Upload, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Lock, 
  FileCheck2, 
  Sparkles, 
  ArrowUpRight, 
  X,
  ExternalLink,
  DollarSign,
  Download
} from 'lucide-react';

export const CandidateDashboard: React.FC = () => {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);

  // Upload Form state
  const [file, setFile] = useState<File | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [totalCtc, setTotalCtc] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);

  const loadData = async () => {
    try {
      const [oData, cData] = await Promise.all([api.getOffers(), api.getConsents()]);
      setOffers(oData);
      setConsents(cData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const verifiedCount = offers.filter(o => o.verification_status === 'Verified').length;
  const pendingCount = offers.filter(o => o.verification_status === 'Pending Verification').length;
  const rejectedCount = offers.filter(o => o.verification_status === 'Rejected').length;
  const pendingConsents = consents.filter(c => c.status === 'Pending').length;

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', file);
    if (companyName) formData.append('company_name', companyName);
    if (jobTitle) formData.append('job_title', jobTitle);
    if (totalCtc) formData.append('total_ctc', totalCtc);

    try {
      const res = await api.uploadOffer(formData);
      setUploadResult(res);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleStatusChange = async (offertrustId: string, newStatus: string) => {
    try {
      await api.updateOfferStatus(offertrustId, newStatus);
      await loadData();
      if (selectedOffer && selectedOffer.offertrust_id === offertrustId) {
        setSelectedOffer(prev => prev ? { ...prev, offer_status: newStatus as any } : null);
      }
    } catch (e: any) {
      alert('Error updating status: ' + e.message);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Candidate Portal</h1>
          <p className="text-sm text-slate-500 mt-1">
            Welcome back, <strong className="text-slate-800">{user?.full_name}</strong>. Manage your verified recruitment offers and privacy consent.
          </p>
        </div>
        <button
          onClick={() => {
            setShowUploadModal(true);
            setUploadResult(null);
          }}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-md shadow-sky-600/20 text-sm font-semibold transition-all transform hover:-translate-y-0.5"
        >
          <Upload className="h-4 w-4" />
          <span>Upload Offer Letter</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Total Uploaded</span>
            <FileText className="h-5 w-5 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3">{offers.length}</div>
          <div className="text-xs text-slate-400 mt-1">Recruitment Records</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 uppercase">Verified Offers</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-3">{verifiedCount}</div>
          <div className="text-xs text-slate-400 mt-1">Cryptographically Authenticated</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-600 uppercase">In Review</span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-3">{pendingCount}</div>
          <div className="text-xs text-slate-400 mt-1">Verification in progress</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-600 uppercase">Consent Requests</span>
            <Lock className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-indigo-600 mt-3">{pendingConsents}</div>
          <div className="text-xs text-slate-400 mt-1">Awaiting your approval</div>
        </div>
      </div>

      {/* Offers Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">My Recruitment Offers</h2>
            <p className="text-xs text-slate-500">Track offer verification status and manage your employment acceptance</p>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading your offers...</div>
        ) : offers.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-700">No offer letters uploaded yet</h3>
            <p className="text-xs text-slate-500 mt-1">Upload your first offer letter to initiate automated verification</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-600 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-5">OfferTrust ID</th>
                  <th className="py-3.5 px-5">Company & Role</th>
                  <th className="py-3.5 px-5">Total CTC</th>
                  <th className="py-3.5 px-5">Verification Seal</th>
                  <th className="py-3.5 px-5">AI Risk Rating</th>
                  <th className="py-3.5 px-5">Offer Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offers.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5 font-mono font-medium text-sky-600">
                      <a href={`/verify/${o.offertrust_id}`} target="_blank" rel="noreferrer" className="hover:underline flex items-center space-x-1">
                        <span>{o.offertrust_id}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900">{o.company_name}</div>
                      <div className="text-slate-500 text-[11px]">{o.job_title} &bull; {o.job_location || 'India'}</div>
                    </td>
                    <td className="py-4 px-5 font-semibold text-slate-900">
                      ₹{o.total_ctc ? (o.total_ctc / 100000).toFixed(2) + ' LPA' : 'Confidential'}
                    </td>
                    <td className="py-4 px-5">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full font-semibold text-[11px] ${
                        o.verification_status === 'Verified'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : o.verification_status === 'Rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {o.verification_status === 'Verified' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                        {o.verification_status}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              (o.risk_score || 0) > 50 ? 'bg-rose-500' : (o.risk_score || 0) > 20 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(o.risk_score || 0, 8)}%` }}
                          />
                        </div>
                        <span className="font-medium text-slate-700">{o.risk_level || 'Low Risk'} ({o.risk_score || 0})</span>
                      </div>
                    </td>
                    <td className="py-4 px-5">
                      <select
                        value={o.offer_status}
                        onChange={(e) => handleStatusChange(o.offertrust_id, e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-500"
                      >
                        <option value="Offered">Offered</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Declined">Declined</option>
                        <option value="Joined">Joined</option>
                        <option value="Withdrawn">Withdrawn</option>
                      </select>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => setSelectedOffer(o)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-xs transition-colors"
                      >
                        Inspect Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Offer Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => setShowUploadModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">Upload Recruitment Offer</h3>
                <p className="text-xs text-slate-500">Automated OCR extraction & cryptographic verification</p>
              </div>
            </div>

            {uploadResult ? (
              <div className="space-y-4">
                <div className={`p-4 rounded-xl border text-xs ${
                  uploadResult.verification_status === 'Verified' 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}>
                  <div className="font-bold text-sm mb-1">
                    {uploadResult.verification_status === 'Verified' ? 'Verification Successful!' : 'Offer Under Review'}
                  </div>
                  <p>OfferTrust ID: <strong>{uploadResult.offertrust_id}</strong></p>
                  <p className="mt-1">AI Risk Rating: <strong>{uploadResult.risk_level} ({uploadResult.risk_score}/100)</strong></p>
                </div>

                {uploadResult.anomalies && uploadResult.anomalies.length > 0 && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                    <span className="font-bold">Detected Anomalies / Advisories:</span>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {uploadResult.anomalies.map((a: string, i: number) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
                  >
                    Close & View in Dashboard
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div className="border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-2xl p-6 text-center transition-colors">
                  <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <label className="cursor-pointer block text-xs font-semibold text-sky-600 hover:text-sky-700">
                    <span>{file ? file.name : 'Choose PDF or image file (max 10MB)'}</span>
                    <input
                      type="file"
                      required
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-slate-400 mt-1">Supports official PDF offer letters, PNG, and JPG scans</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700">Company Name (Optional)</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Auto-extracted by OCR if empty"
                      className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700">Role / Position (Optional)</label>
                    <input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Auto-extracted by OCR if empty"
                      className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="font-semibold text-slate-700">Stated Total CTC in INR (Optional)</label>
                  <input
                    type="number"
                    value={totalCtc}
                    onChange={(e) => setTotalCtc(e.target.value)}
                    placeholder="e.g. 1800000"
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading || !file}
                    className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-all flex items-center space-x-1.5"
                  >
                    {uploading ? (
                      <span>Running OCR & AI Risk Engine...</span>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Run Verification</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Offer Inspection Modal */}
      {selectedOffer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedOffer(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-3 mb-5">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-slate-900">{selectedOffer.company_name}</h3>
                <span className="text-xs font-mono text-sky-600 font-semibold">{selectedOffer.offertrust_id}</span>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Designation / Role:</span>
                  <strong className="text-slate-800">{selectedOffer.job_title}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Offer Date:</span>
                  <strong className="text-slate-800">{selectedOffer.offer_date || 'N/A'}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Joining Date:</span>
                  <strong className="text-slate-800">{selectedOffer.joining_date || 'N/A'}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Compensation (CTC):</span>
                  <strong className="text-emerald-700">₹{selectedOffer.total_ctc ? selectedOffer.total_ctc.toLocaleString() : 'Confidential'}</strong>
                </div>
                {selectedOffer.fixed_salary && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Base / Fixed Salary:</span>
                    <span className="text-slate-800">₹{selectedOffer.fixed_salary.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* SHA-256 Hash */}
              <div className="bg-slate-900 text-slate-300 p-3.5 rounded-xl font-mono text-[11px] break-all border border-slate-800">
                <span className="text-sky-400 font-bold block mb-1">Cryptographic Fingerprint (SHA-256):</span>
                {selectedOffer.file_hash_sha256 || 'Generating ledger hash...'}
              </div>

              {/* AI Risk Score Analysis */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">AI Risk Assessment:</span>
                  <span className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                    (selectedOffer.risk_score || 0) > 50 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {selectedOffer.risk_level} ({selectedOffer.risk_score}/100)
                  </span>
                </div>
                {selectedOffer.anomalies && selectedOffer.anomalies.length > 0 ? (
                  <ul className="list-disc pl-4 text-rose-700 space-y-1">
                    {selectedOffer.anomalies.map((anom, idx) => (
                      <li key={idx}>{anom}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-emerald-700">No fraudulent patterns or domain mismatches detected.</p>
                )}
                {selectedOffer.risk_recommendation && (
                  <p className="text-slate-500 text-[11px] mt-1 italic">
                    Recommendation: {selectedOffer.risk_recommendation}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3">
                <a
                  href={`http://localhost:8000/api/offers/download/${selectedOffer.offertrust_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl flex items-center space-x-1.5 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Offer PDF</span>
                </a>
                <a
                  href={`/verify/${selectedOffer.offertrust_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl flex items-center space-x-1.5 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Public QR Seal</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
