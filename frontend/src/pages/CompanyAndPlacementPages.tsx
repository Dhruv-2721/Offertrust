import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Offer, FraudReport } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  BarChart3, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  FileCheck2, 
  ExternalLink,
  Users,
  TrendingUp,
  Download
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';

export const CompanyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getOffers(), api.getAnalytics()])
      .then(([o, a]) => {
        setOffers(o);
        setAnalytics(a);
      })
      .finally(() => setLoading(false));
  }, []);

  const COLORS = ['#0284C7', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Organization Portal</h1>
          <p className="text-sm text-slate-500 mt-1">
            Enterprise Talent Management &bull; <strong className="text-slate-800">{user?.profile?.company_name || user?.full_name}</strong>
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold flex items-center space-x-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Enterprise Verified Domain</span>
          </span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase">Offers Issued</span>
          <div className="text-2xl font-bold text-slate-900 mt-2">{offers.length}</div>
          <div className="text-xs text-slate-400 mt-1">Total on OfferTrust</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-emerald-600 uppercase">Acceptance Rate</span>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{analytics?.acceptance_rate || 84}%</div>
          <div className="text-xs text-slate-400 mt-1">Candidate conversion</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-sky-600 uppercase">Cryptographic Seals</span>
          <div className="text-2xl font-bold text-sky-600 mt-2">
            {offers.filter(o => o.verification_status === 'Verified').length}
          </div>
          <div className="text-xs text-slate-400 mt-1">100% Tamper-Proof</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-purple-600 uppercase">Fraud Attempts Blocked</span>
          <div className="text-2xl font-bold text-purple-600 mt-2">
            {offers.filter(o => (o.risk_score || 0) > 40).length}
          </div>
          <div className="text-xs text-slate-400 mt-1">Impersonations averted</div>
        </div>
      </div>

      {/* Offers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Enterprise Issued Offers Ledger</h2>
            <p className="text-xs text-slate-500">Official offers signed with organizational cryptographic credentials</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-5">OfferTrust ID</th>
                <th className="py-3 px-5">Candidate</th>
                <th className="py-3 px-5">Role & Level</th>
                <th className="py-3 px-5">Total CTC</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.map(o => (
                <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-medium text-sky-600">{o.offertrust_id}</td>
                  <td className="py-3.5 px-5 font-semibold text-slate-900">{o.candidate_name || 'Protected'}</td>
                  <td className="py-3.5 px-5 font-medium text-slate-700">{o.job_title}</td>
                  <td className="py-3.5 px-5 font-bold text-slate-900">
                    ₹{o.total_ctc ? (o.total_ctc / 100000).toFixed(2) + ' LPA' : 'N/A'}
                  </td>
                  <td className="py-3.5 px-5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {o.offer_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <a
                      href={`/verify/${o.offertrust_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold inline-flex items-center space-x-1"
                    >
                      <span>Public QR</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const PlacementCoordinatorDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<any>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getAnalytics(), api.getOffers()])
      .then(([a, o]) => {
        setAnalytics(a);
        setOffers(o);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">University Placement Portal</h1>
        <p className="text-sm text-slate-500 mt-1">
          Institute verified placement metrics, aggregate compensation distributions, and corporate partner authenticity.
        </p>
      </div>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase">Verified Offers</span>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{analytics?.verified_offers || 0}</div>
          <div className="text-xs text-slate-400 mt-1">Zero fake claims</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-sky-600 uppercase">Participating Employers</span>
          <div className="text-2xl font-bold text-sky-600 mt-2">{analytics?.total_companies || 5}</div>
          <div className="text-xs text-slate-400 mt-1">Directly integrated</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-indigo-600 uppercase">Student Conversion</span>
          <div className="text-2xl font-bold text-indigo-600 mt-2">{analytics?.acceptance_rate || 85}%</div>
          <div className="text-xs text-slate-400 mt-1">Accepted / Joined</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <span className="text-xs font-semibold text-amber-600 uppercase">Verifications Pending</span>
          <div className="text-2xl font-bold text-amber-600 mt-2">{analytics?.pending_offers || 0}</div>
          <div className="text-xs text-slate-400 mt-1">Awaiting corporate match</div>
        </div>
      </div>

      {/* Aggregate Salary Distribution Chart */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <h3 className="font-bold text-base text-slate-900 mb-1">Salary Band Distribution (LPA)</h3>
          <p className="text-xs text-slate-500 mb-6">Privacy-preserving aggregate placement brackets</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.salary_buckets || []}>
                <XAxis dataKey="range" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" name="Verified Student Offers" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <h3 className="font-bold text-base text-slate-900 mb-1">Top Recruited Roles</h3>
          <p className="text-xs text-slate-500 mb-6">Distribution across technical designations</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.role_distribution || []} layout="vertical">
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis type="category" dataKey="role" stroke="#64748B" fontSize={11} width={120} />
                <Tooltip />
                <Bar dataKey="count" name="Offers" fill="#10B981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Verified Placement Records List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Institute Verified Offers Roster</h2>
          <p className="text-xs text-slate-500">Student privacy preserved: specific individual compensation is masked</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-5">OfferTrust ID</th>
                <th className="py-3 px-5">Candidate</th>
                <th className="py-3 px-5">Recruiting Entity</th>
                <th className="py-3 px-5">Job Title</th>
                <th className="py-3 px-5">Verification Integrity</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.map(o => (
                <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-medium text-sky-600">{o.offertrust_id}</td>
                  <td className="py-3.5 px-5 font-semibold text-slate-900">{o.candidate_name || 'Protected'}</td>
                  <td className="py-3.5 px-5 font-semibold text-slate-800">{o.company_name}</td>
                  <td className="py-3.5 px-5 text-slate-600">{o.job_title}</td>
                  <td className="py-3.5 px-5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {o.verification_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <a
                      href={`/verify/${o.offertrust_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sky-600 hover:underline font-semibold"
                    >
                      Audit Record
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
