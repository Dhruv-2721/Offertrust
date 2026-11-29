import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, DEMO_ACCOUNTS } from '../context/AuthContext';
import { api } from '../services/api';
import { Notification } from '../types';
import { 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  Lock, 
  AlertTriangle, 
  Users, 
  BarChart3, 
  History, 
  Bell, 
  LogOut, 
  Menu, 
  X,
  Search,
  Sparkles,
  Building2,
  FileCheck2,
  ArrowRight
} from 'lucide-react';

interface SidebarProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<SidebarProps> = ({ children }) => {
  const { user, logout, switchDemoUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const [searchId, setSearchId] = useState('');

  useEffect(() => {
    if (user) {
      api.getNotifications().then(setNotifications).catch(() => {});
    }
  }, [user, location.pathname]);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleVerifySearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchId.trim()) {
      navigate(`/verify/${searchId.trim().toUpperCase()}`);
    }
  };

  const getNavLinks = () => {
    if (!user) return [];
    const role = user.role;
    const links = [];

    // Common Overview
    links.push({ path: `/${role}/dashboard`, label: 'Dashboard Overview', icon: BarChart3 });

    if (role === 'candidate') {
      links.push({ path: '/candidate/offers', label: 'My Offers & Upload', icon: FileText });
      links.push({ path: '/candidate/consent', label: 'Consent Center', icon: Lock });
      links.push({ path: '/candidate/fraud', label: 'Report Fraud', icon: AlertTriangle });
      links.push({ path: '/candidate/audit', label: 'My Audit Trail', icon: History });
    } else if (role === 'hr') {
      links.push({ path: '/hr/verify', label: 'Verify Candidates', icon: Search });
      links.push({ path: '/hr/offers', label: 'Company Offers', icon: FileCheck2 });
      links.push({ path: '/hr/issue', label: 'Issue Official Offer', icon: Sparkles });
      links.push({ path: '/hr/fraud', label: 'Flag Suspicious Offer', icon: AlertTriangle });
    } else if (role === 'company') {
      links.push({ path: '/company/offers', label: 'Issued Offers Ledger', icon: FileCheck2 });
      links.push({ path: '/company/issue', label: 'Issue New Offer', icon: Sparkles });
      links.push({ path: '/company/analytics', label: 'Recruitment Analytics', icon: BarChart3 });
      links.push({ path: '/company/fraud', label: 'Fraud Monitoring', icon: AlertTriangle });
    } else if (role === 'placement_coordinator') {
      links.push({ path: '/placement/analytics', label: 'Placement Trends', icon: BarChart3 });
      links.push({ path: '/placement/offers', label: 'Verified Offers', icon: CheckCircle2 });
      links.push({ path: '/placement/audit', label: 'Integrity Logs', icon: History });
    } else if (role === 'admin') {
      links.push({ path: '/admin/verification', label: 'Verification Queue', icon: CheckCircle2 });
      links.push({ path: '/admin/fraud', label: 'Fraud Investigations', icon: AlertTriangle });
      links.push({ path: '/admin/blacklist', label: 'Blacklist & Appeals', icon: ShieldCheck });
      links.push({ path: '/admin/analytics', label: 'Platform Analytics', icon: BarChart3 });
      links.push({ path: '/admin/audit', label: 'Cryptographic Audit', icon: History });
    }

    return links;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="h-6 w-6 text-sky-400" />
          <span className="font-bold tracking-tight text-lg">OfferTrust</span>
        </div>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="p-1 text-slate-300 hover:text-white">
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-200 flex flex-col justify-between
        transform transition-transform duration-200 ease-in-out md:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div>
          {/* Brand Logo */}
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="bg-sky-500/10 p-2 rounded-xl border border-sky-500/20 text-sky-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <span className="font-bold text-lg text-white tracking-tight">OfferTrust</span>
                <span className="block text-[10px] uppercase font-semibold text-sky-400 tracking-wider">Protocol</span>
              </div>
            </Link>
          </div>

          {/* User Profile Card */}
          <div className="p-4 mx-3 my-3 bg-slate-800/60 rounded-xl border border-slate-700/50">
            <div className="flex items-center space-x-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="overflow-hidden">
                <div className="text-sm font-semibold text-white truncate">{user?.full_name}</div>
                <div className="text-xs text-sky-400 capitalize font-medium">{user?.role?.replace('_', ' ')}</div>
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="px-3 space-y-1 mt-2">
            {getNavLinks().map((item) => {
              const active = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active 
                      ? 'bg-sky-500 text-white shadow-sm' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Demo Role Switcher in Sidebar */}
        <div className="p-3 border-t border-slate-800">
          <div className="mb-2 px-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400 flex items-center justify-between">
            <span>Hackathon Demo Switcher</span>
            <span className="bg-sky-500/20 text-sky-400 text-[10px] px-1.5 py-0.5 rounded">Fast Testing</span>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {Object.entries(DEMO_ACCOUNTS).map(([rKey, info]) => (
              <button
                key={rKey}
                onClick={async () => {
                  await switchDemoUser(rKey);
                  navigate(`/${rKey}/dashboard`);
                  setMobileOpen(false);
                }}
                className={`text-left px-2.5 py-1.5 rounded text-xs font-medium transition-colors truncate ${
                  user?.role === rKey 
                    ? 'bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/40' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {info.label.split('(')[0]}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full mt-3 flex items-center justify-center space-x-2 py-2 px-3 rounded-lg text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between sticky top-0 z-30">
          {/* Quick ID verify input */}
          <form onSubmit={handleVerifySearch} className="relative w-full max-w-sm hidden sm:block">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Query public OfferTrust ID (e.g. OT-2026-000101)..."
              className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
            />
          </form>

          {/* Right Header Actions */}
          <div className="flex items-center space-x-4 ml-auto">
            <Link
              to="/verify/OT-2026-000101"
              className="hidden lg:flex items-center space-x-1.5 text-xs font-medium text-sky-600 hover:text-sky-700 bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Inspect Sample Public QR Seal</span>
            </Link>

            {/* Notification Center Popover */}
            <div className="relative">
              <button
                onClick={() => setShowNotes(!showNotes)}
                className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-4 w-4 bg-rose-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotes && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                  <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-semibold text-xs text-slate-800">Notifications ({notifications.length})</span>
                    <button 
                      onClick={() => {
                        api.getNotifications().then(setNotifications);
                      }} 
                      className="text-[11px] text-sky-600 hover:underline"
                    >
                      Refresh
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            api.markNotificationRead(n.id);
                            setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, is_read: true } : item));
                            if (n.link_url) navigate(n.link_url);
                            setShowNotes(false);
                          }}
                          className={`p-3 text-xs cursor-pointer hover:bg-slate-50 transition-colors ${!n.is_read ? 'bg-sky-50/50' : ''}`}
                        >
                          <div className="font-semibold text-slate-800">{n.title}</div>
                          <div className="text-slate-600 mt-0.5 line-clamp-2">{n.message}</div>
                          <div className="text-[10px] text-slate-400 mt-1">{n.created_at}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-slate-200"></div>

            <span className="text-xs text-slate-500 hidden sm:inline">
              Signed in as <strong className="text-slate-800 font-semibold">{user?.email}</strong>
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 md:p-8 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};
