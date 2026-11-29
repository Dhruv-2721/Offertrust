import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Lock, 
  Building2, 
  FileCheck2, 
  ArrowLeft,
  Calendar,
  MapPin,
  Fingerprint,
  ExternalLink
} from 'lucide-react';

export const PublicVerifyPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      setLoading(true);
      api.publicVerify(id)
        .then(setData)
        .catch(err => setError(err.message || 'Error checking verification seal'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      <div className="max-w-xl w-full space-y-6">
        {/* Header Branding */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center space-x-2 text-sky-600 hover:text-sky-700 font-semibold text-xs mb-3">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to OfferTrust Protocol</span>
          </Link>
          <div className="flex items-center justify-center space-x-2.5">
            <div className="bg-sky-500 text-white p-2 rounded-xl shadow-md shadow-sky-500/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <span className="font-extrabold text-2xl text-slate-900 tracking-tight">OfferTrust</span>
          </div>
          <span className="text-[11px] font-bold text-slate-400 tracking-widest uppercase block mt-1">
            Decentralized Public Verification Registry
          </span>
        </div>

        {/* Verification Card */}
        {loading ? (
          <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center shadow-xl">
            <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full mx-auto mb-3"></div>
            <p className="text-xs text-slate-500 font-semibold">Querying OfferTrust cryptographic ledger...</p>
          </div>
        ) : error || !data || !data.found ? (
          <div className="bg-white p-8 rounded-3xl border border-rose-200 shadow-xl text-center space-y-4">
            <div className="h-14 w-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto border border-rose-100">
              <XCircle className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Record Not Verified</h2>
            <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
              {data?.message || `No authentic recruitment record found matching Offer ID '${id}'. This document may be fraudulent, altered, or unverified.`}
            </p>
            <div className="pt-2">
              <Link to="/login" className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md">
                Report Fraudulent Offer
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden relative">
            {/* Top Verification Status Badge */}
            <div className={`p-6 text-center text-white ${
              data.verification_status === 'Verified' ? 'bg-gradient-to-r from-emerald-600 to-teal-700' :
              data.verification_status === 'Rejected' ? 'bg-gradient-to-r from-rose-600 to-pink-700' :
              'bg-gradient-to-r from-amber-600 to-orange-700'
            }`}>
              <div className="h-12 w-12 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2 backdrop-blur-sm">
                {data.verification_status === 'Verified' ? (
                  <CheckCircle2 className="h-7 w-7 text-white" />
                ) : (
                  <AlertTriangle className="h-7 w-7 text-white" />
                )}
              </div>
              <h2 className="text-xl font-extrabold tracking-tight">
                {data.verification_status === 'Verified' ? 'Authentic Offer Record' : data.verification_status}
              </h2>
              <span className="font-mono text-xs opacity-90 block mt-0.5 font-bold">
                OfferTrust ID: {data.offertrust_id}
              </span>
            </div>

            {/* Document Details Body */}
            <div className="p-6 md:p-8 space-y-5 text-xs">
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Issuing Enterprise:</span>
                  <div className="text-right">
                    <span className="font-bold text-slate-900 text-sm block">{data.company_name}</span>
                    {data.company_verified && (
                      <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Pre-Verified Employer
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Position / Role:</span>
                  <strong className="text-slate-900 text-sm">{data.job_title}</strong>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Work Location:</span>
                  <span className="text-slate-700 font-semibold">{data.job_location || 'India'}</span>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Offer Issue Date:</span>
                  <span className="text-slate-700 font-semibold">{data.offer_date || 'N/A'}</span>
                </div>

                {data.verified_at && (
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Verified On:</span>
                    <span className="text-emerald-700 font-bold">{data.verified_at}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Document Integrity:</span>
                  <span className="text-slate-700 font-semibold">{data.document_integrity}</span>
                </div>
              </div>

              {/* SHA-256 Hash Display */}
              {data.file_hash_sha256 && (
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 font-mono text-[11px] text-slate-600 flex items-center justify-between">
                  <span className="flex items-center space-x-1.5 font-bold text-slate-700">
                    <Fingerprint className="h-4 w-4 text-sky-600" />
                    <span>Cryptographic Seal:</span>
                  </span>
                  <span className="text-slate-500">{data.file_hash_sha256}</span>
                </div>
              )}

              {/* Privacy Notice Box */}
              <div className="p-4 bg-sky-50 rounded-2xl border border-sky-100 text-slate-600 flex items-start space-x-3 text-[11px] leading-relaxed">
                <Lock className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-800 font-semibold">Strict Privacy Compliance:</strong> {data.notice}
                </div>
              </div>

              {/* Footer action */}
              <div className="pt-2 text-center">
                <Link
                  to="/login"
                  className="w-full block py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors shadow-md"
                >
                  Sign In to Request Compensation Consent
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
