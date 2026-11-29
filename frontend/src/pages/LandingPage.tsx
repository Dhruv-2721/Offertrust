import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Search, 
  ArrowRight, 
  Lock, 
  CheckCircle2, 
  AlertTriangle, 
  FileCheck2, 
  Zap, 
  BarChart3, 
  QrCode, 
  Building2, 
  UserCheck, 
  Sparkles,
  ChevronRight
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [verifyInput, setVerifyInput] = useState('');

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyInput.trim()) {
      navigate(`/verify/${verifyInput.trim().toUpperCase()}`);
    } else {
      navigate('/verify/OT-2026-000101');
    }
  };

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 scroll-smooth">
      {/* 1. Navbar */}
      <nav className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-sky-500 text-white p-2 rounded-xl shadow-md shadow-sky-500/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <span className="font-extrabold text-xl text-slate-900 tracking-tight">OfferTrust</span>
              <span className="text-[10px] block font-bold text-sky-600 tracking-widest uppercase">Verified Recruitment Protocol</span>
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-8 text-sm font-semibold text-slate-600">
            <a 
              href="#how-it-works" 
              onClick={(e) => scrollToSection(e, 'how-it-works')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              How It Works
            </a>
            <a 
              href="#features" 
              onClick={(e) => scrollToSection(e, 'features')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              Fraud Shield
            </a>
            <a 
              href="#verification-workflow" 
              onClick={(e) => scrollToSection(e, 'verification-workflow')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              Verification Flow
            </a>
            <a 
              href="#transparency" 
              onClick={(e) => scrollToSection(e, 'transparency')}
              className="hover:text-sky-600 transition-colors cursor-pointer"
            >
              Public Transparency
            </a>
          </div>

          <div className="flex items-center space-x-3">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-sky-600 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-xl shadow-md shadow-sky-600/20 transition-all transform hover:-translate-y-0.5"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-28 bg-gradient-to-b from-sky-50/50 via-white to-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-sky-50 border border-sky-200/60 text-sky-700 text-xs font-semibold mb-6 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-sky-600" />
              <span>Next-Gen Cryptographic Offer Letter Verification Engine</span>
            </div>

            <h1 className="text-5xl md:text-6xl font-extrabold text-slate-950 tracking-tight leading-[1.15]">
              Every Offer Deserves to Be <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-indigo-600">Trusted</span>.
            </h1>

            <p className="mt-6 text-lg md:text-xl text-slate-600 leading-relaxed font-normal">
              OfferTrust helps candidates, recruiters and companies verify recruitment offers, protect confidential compensation information and build a transparent hiring ecosystem.
            </p>

            {/* Quick Public Lookup Search Box */}
            <form onSubmit={handleVerify} className="mt-10 max-w-xl mx-auto flex items-center bg-white p-2 rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-200">
              <Search className="h-5 w-5 text-slate-400 ml-3" />
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder="Enter OfferTrust ID (e.g. OT-2026-000101)..."
                className="w-full px-3 py-3 text-sm focus:outline-none text-slate-800 placeholder-slate-400"
              />
              <button
                type="submit"
                className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-sky-600/30 flex items-center space-x-2 shrink-0"
              >
                <span>Verify Offer</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 flex items-center justify-center space-x-6 text-xs text-slate-500">
              <span className="flex items-center space-x-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>Zero False Disclosures</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <Lock className="h-4 w-4 text-sky-500" />
                <span>Candidate-Controlled Privacy</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <ShieldCheck className="h-4 w-4 text-indigo-500" />
                <span>AI Risk Scoring</span>
              </span>
            </div>
          </div>

          {/* 3. Animated Verification Flow Visualization (Anchor: #how-it-works & #verification-workflow) */}
          <div id="how-it-works" className="mt-16 bg-slate-900 rounded-3xl p-8 md:p-12 shadow-2xl border border-slate-800 text-white relative overflow-hidden scroll-mt-24">
            <div id="verification-workflow" className="scroll-mt-24"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="text-center mb-10">
              <span className="text-xs uppercase tracking-widest text-sky-400 font-bold">Interactive Verification Protocol</span>
              <h3 className="text-2xl font-bold mt-1 text-white">How Recruitment Offers Flow Securely</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative items-center">
              {/* Step 1 */}
              <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700 text-center">
                <div className="h-10 w-10 mx-auto bg-sky-500/20 text-sky-400 rounded-xl flex items-center justify-center mb-3">
                  <UserCheck className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-sm text-white">1. Candidate</h4>
                <p className="text-xs text-slate-400 mt-1">Uploads PDF/Image offer document securely</p>
              </div>

              {/* Arrow */}
              <div className="hidden md:flex justify-center text-slate-600">
                <ChevronRight className="h-6 w-6 animate-pulse text-sky-400" />
              </div>

              {/* Step 2 */}
              <div className="bg-slate-800/80 p-5 rounded-2xl border border-indigo-500/40 text-center relative shadow-lg shadow-indigo-500/10">
                <div className="absolute -top-2.5 right-2 bg-indigo-500 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  AI + OCR
                </div>
                <div className="h-10 w-10 mx-auto bg-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center mb-3">
                  <Zap className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-sm text-white">2. Engine</h4>
                <p className="text-xs text-slate-400 mt-1">OCR extraction, SHA-256 hash & AI risk score</p>
              </div>

              {/* Arrow */}
              <div className="hidden md:flex justify-center text-slate-600">
                <ChevronRight className="h-6 w-6 animate-pulse text-sky-400" />
              </div>

              {/* Step 3 */}
              <div className="bg-slate-800/80 p-5 rounded-2xl border border-emerald-500/40 text-center shadow-lg shadow-emerald-500/10">
                <div className="h-10 w-10 mx-auto bg-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center mb-3">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-sm text-white">3. Verified Record</h4>
                <p className="text-xs text-slate-400 mt-1">Minted OfferTrust ID & QR Verification Seal</p>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400">
              <span className="flex items-center space-x-2">
                <Lock className="h-4 w-4 text-emerald-400" />
                <span>Candidate Consent Gate: HR can only access confidential CTC upon candidate's approval.</span>
              </span>
              <Link to="/register" className="mt-3 sm:mt-0 font-semibold text-sky-400 hover:text-sky-300 flex items-center space-x-1">
                <span>Deploy with OfferTrust</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Core Features Grid (Anchor: #features) */}
      <section id="features" className="py-24 bg-slate-50 border-y border-slate-200/60 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold text-sky-600 uppercase tracking-widest">Enterprise Pillars</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mt-2">Engineered to Eliminate Recruitment Fraud</h2>
            <p className="text-slate-600 mt-3 text-sm md:text-base">
              A comprehensive cryptographic and AI-backed suite protecting candidates, educational institutes, and employers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-5 border border-emerald-100">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Verified Offers Ledger</h3>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Cryptographic SHA-256 fingerprinting ensures offer letters cannot be edited, falsified, or duplicated across candidates.
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-5 border border-indigo-100">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">AI-Assisted Risk Scoring</h3>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Automated heuristics detect free public mailboxes, mathematical compensation discrepancies, and blacklisted entities.
              </p>
            </div>

            {/* Card 3 */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-sky-50 text-sky-600 rounded-xl flex items-center justify-center mb-5 border border-sky-100">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Candidate Consent Gate</h3>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Salary privacy is non-negotiable. Prospective employers only view compensation figures when the candidate grants granular consent.
              </p>
            </div>

            {/* Card 4 */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-5 border border-amber-100">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Evidence-Based Fraud Reporting</h3>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Whistleblower reporting system with investigation workflows, allowing evidence attachment and formal blacklist appeals.
              </p>
            </div>

            {/* Card 5 */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-5 border border-purple-100">
                <BarChart3 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Placement Analytics</h3>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Privacy-preserving aggregate metrics for university placement officers: track legitimate hiring trends without exposing private data.
              </p>
            </div>

            {/* Card 6 */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
              <div className="h-12 w-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mb-5 border border-rose-100">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Tamper-Proof Audit Chain</h3>
              <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                Chronological hash-linked logs of all logins, uploads, verifications and consent grants ensuring complete institutional accountability.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Live Demo Statistics & Public Transparency (Anchor: #transparency) */}
      <section id="transparency" className="py-16 bg-white border-b border-slate-100 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-8">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Public Transparency & Integrity Statistics</span>
            <h3 className="text-xl font-bold text-slate-900 mt-1">Real-Time Verification Network Health</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-4xl font-extrabold text-slate-900">100%</div>
              <div className="text-xs font-semibold text-slate-500 mt-1 uppercase">Cryptographic Sealing</div>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-4xl font-extrabold text-emerald-600">85%+</div>
              <div className="text-xs font-semibold text-slate-500 mt-1 uppercase">Verified Offer Rate</div>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-4xl font-extrabold text-indigo-600">&lt; 2s</div>
              <div className="text-xs font-semibold text-slate-500 mt-1 uppercase">Instant AI Verification</div>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-4xl font-extrabold text-rose-600">0</div>
              <div className="text-xs font-semibold text-slate-500 mt-1 uppercase">Salary Leaks Allowed</div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Call to Action Banner */}
      <section className="py-20 bg-slate-900 text-white text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-6 relative z-10">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            Build Trust Into Every Hiring Decision.
          </h2>
          <p className="mt-4 text-slate-400 text-base md:text-lg max-w-2xl mx-auto">
            Experience the verified recruitment ecosystem firsthand with pre-loaded demo credentials for candidates, recruiters, and administrators.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-3.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-lg shadow-sky-500/20"
            >
              Explore Live Demo Portals
            </Link>
            <Link
              to="/verify/OT-2026-000101"
              className="w-full sm:w-auto px-8 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm rounded-xl border border-slate-700 transition-all"
            >
              Inspect Public Verification Page
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Footer */}
      <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-800 text-sm">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <ShieldCheck className="h-6 w-6 text-sky-400" />
            <span className="font-bold text-white tracking-tight">OfferTrust</span>
            <span className="text-xs text-slate-400">— Verify Offers. Protect Trust. Empower Careers.</span>
          </div>
          <div className="text-xs text-slate-400">
            Hackathon Production Prototype &bull; Engineered with React, TypeScript & FastAPI
          </div>
        </div>
      </footer>
    </div>
  );
};
