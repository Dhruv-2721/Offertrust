import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './components/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';

// Route-level code splitting for performance optimization
const CandidateDashboard = lazy(() => import('./pages/CandidateDashboard').then(m => ({ default: m.CandidateDashboard })));
const CandidateConsentPage = lazy(() => import('./pages/CandidateSubPages').then(m => ({ default: m.CandidateConsentPage })));
const CandidateAuditPage = lazy(() => import('./pages/CandidateSubPages').then(m => ({ default: m.CandidateAuditPage })));
const HRDashboard = lazy(() => import('./pages/HRDashboard').then(m => ({ default: m.HRDashboard })));
const CompanyDashboard = lazy(() => import('./pages/CompanyAndPlacementPages').then(m => ({ default: m.CompanyDashboard })));
const PlacementCoordinatorDashboard = lazy(() => import('./pages/CompanyAndPlacementPages').then(m => ({ default: m.PlacementCoordinatorDashboard })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const PublicVerifyPage = lazy(() => import('./pages/PublicVerifyPage').then(m => ({ default: m.PublicVerifyPage })));
const FraudReportPage = lazy(() => import('./pages/FraudReportPage').then(m => ({ default: m.FraudReportPage })));

const LoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center" role="status" aria-live="polite">
    <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full mb-3" aria-hidden="true" />
    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Loading secure view...</span>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50" role="status" aria-live="polite">
        <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full" aria-hidden="true"></div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}/dashboard`} replace />;
  }
  return <DashboardLayout><Suspense fallback={<LoadingFallback />}>{children}</Suspense></DashboardLayout>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify/:id" element={<PublicVerifyPage />} />

            {/* Candidate Dashboard */}
            <Route path="/candidate/dashboard" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateDashboard /></ProtectedRoute>} />
            <Route path="/candidate/offers" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateDashboard /></ProtectedRoute>} />
            <Route path="/candidate/consent" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateConsentPage /></ProtectedRoute>} />
            <Route path="/candidate/audit" element={<ProtectedRoute allowedRoles={['candidate']}><CandidateAuditPage /></ProtectedRoute>} />
            <Route path="/candidate/fraud" element={<ProtectedRoute allowedRoles={['candidate']}><FraudReportPage /></ProtectedRoute>} />

            {/* HR Dashboard */}
            <Route path="/hr/dashboard" element={<ProtectedRoute allowedRoles={['hr']}><HRDashboard /></ProtectedRoute>} />
            <Route path="/hr/verify" element={<ProtectedRoute allowedRoles={['hr']}><HRDashboard /></ProtectedRoute>} />
            <Route path="/hr/offers" element={<ProtectedRoute allowedRoles={['hr']}><HRDashboard /></ProtectedRoute>} />
            <Route path="/hr/issue" element={<ProtectedRoute allowedRoles={['hr']}><HRDashboard /></ProtectedRoute>} />
            <Route path="/hr/fraud" element={<ProtectedRoute allowedRoles={['hr']}><FraudReportPage /></ProtectedRoute>} />

            {/* Company Dashboard */}
            <Route path="/company/dashboard" element={<ProtectedRoute allowedRoles={['company']}><CompanyDashboard /></ProtectedRoute>} />
            <Route path="/company/offers" element={<ProtectedRoute allowedRoles={['company']}><CompanyDashboard /></ProtectedRoute>} />
            <Route path="/company/issue" element={<ProtectedRoute allowedRoles={['company']}><CompanyDashboard /></ProtectedRoute>} />
            <Route path="/company/analytics" element={<ProtectedRoute allowedRoles={['company']}><CompanyDashboard /></ProtectedRoute>} />
            <Route path="/company/fraud" element={<ProtectedRoute allowedRoles={['company']}><FraudReportPage /></ProtectedRoute>} />

            {/* Placement Coordinator Dashboard */}
            <Route path="/placement_coordinator/dashboard" element={<ProtectedRoute allowedRoles={['placement_coordinator']}><PlacementCoordinatorDashboard /></ProtectedRoute>} />
            <Route path="/placement/dashboard" element={<ProtectedRoute allowedRoles={['placement_coordinator']}><PlacementCoordinatorDashboard /></ProtectedRoute>} />
            <Route path="/placement/analytics" element={<ProtectedRoute allowedRoles={['placement_coordinator']}><PlacementCoordinatorDashboard /></ProtectedRoute>} />
            <Route path="/placement/offers" element={<ProtectedRoute allowedRoles={['placement_coordinator']}><PlacementCoordinatorDashboard /></ProtectedRoute>} />
            <Route path="/placement/audit" element={<ProtectedRoute allowedRoles={['placement_coordinator']}><CandidateAuditPage /></ProtectedRoute>} />

            {/* Administrator Dashboard */}
            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/verification" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/fraud" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/blacklist" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/audit" element={<ProtectedRoute allowedRoles={['admin']}><CandidateAuditPage /></ProtectedRoute>} />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
