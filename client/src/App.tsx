import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { apiRequest, clearAuthSession, getStoredToken, setAuthSession } from './lib/api';
import { User } from './types';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentProfile } from './pages/student/StudentProfile';
import { BrowseOpportunities } from './pages/student/BrowseOpportunities';
import { StudentApplications } from './pages/student/StudentApplications';
import { MyInternship } from './pages/student/MyInternship';
import { AttendanceProgress } from './pages/student/AttendanceProgress';
import { DocumentsPage } from './pages/student/DocumentsPage';
import { EvaluationsPage } from './pages/student/EvaluationsPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { CoordinatorDashboard } from './pages/coordinator/CoordinatorDashboard';
import { OpportunityApprovals } from './pages/coordinator/OpportunityApprovals';
import { ApplicationReviews } from './pages/coordinator/ApplicationReviews';
import { DocumentReviews } from './pages/coordinator/DocumentReviews';
import { MonitorInternships } from './pages/coordinator/MonitorInternships';
import { ReportsPage } from './pages/coordinator/ReportsPage';
import { CompanyDashboard } from './pages/company/CompanyDashboard';
import { PostOpportunity } from './pages/company/PostOpportunity';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ManageUsers } from './pages/admin/ManageUsers';
import { ManageCompanies } from './pages/admin/ManageCompanies';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setChecking(false);
      return;
    }
    apiRequest<{ user: User }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => clearAuthSession())
      .finally(() => setChecking(false));
  }, []);

  const handleLogin = (token: string, loggedInUser: User) => {
    setAuthSession(token, loggedInUser);
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    clearAuthSession();
    setUser(null);
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading InternHub...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const defaultHome = `/${user.role}`;

  return (
    <BrowserRouter>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Navigate to={defaultHome} replace />} />

          {/* Student Portal */}
          {user.role === 'student' && (
            <>
              <Route path="/student" element={<StudentDashboard />} />
              <Route path="/student/profile" element={<StudentProfile />} />
              <Route path="/student/opportunities" element={<BrowseOpportunities />} />
              <Route path="/student/applications" element={<StudentApplications />} />
              <Route path="/student/internship" element={<MyInternship />} />
              <Route path="/student/attendance" element={<AttendanceProgress />} />
              <Route path="/student/documents" element={<DocumentsPage />} />
              <Route path="/student/evaluations" element={<EvaluationsPage />} />
            </>
          )}

          {/* Coordinator Portal */}
          {user.role === 'coordinator' && (
            <>
              <Route path="/coordinator" element={<CoordinatorDashboard />} />
              <Route path="/coordinator/opportunities" element={<OpportunityApprovals />} />
              <Route path="/coordinator/applications" element={<ApplicationReviews />} />
              <Route path="/coordinator/documents" element={<DocumentReviews />} />
              <Route path="/coordinator/internships" element={<MonitorInternships />} />
              <Route path="/coordinator/reports" element={<ReportsPage />} />
            </>
          )}

          {/* Company Portal */}
          {user.role === 'company' && (
            <>
              <Route path="/company" element={<CompanyDashboard />} />
              <Route path="/company/post" element={<PostOpportunity />} />
              <Route path="/company/applicants" element={<ApplicationReviews />} />
              <Route path="/company/interns" element={<MonitorInternships />} />
            </>
          )}

          {/* Admin Portal */}
          {user.role === 'admin' && (
            <>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<ManageUsers />} />
              <Route path="/admin/companies" element={<ManageCompanies />} />
              <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
              <Route path="/coordinator/reports" element={<ReportsPage />} />
            </>
          )}

          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to={defaultHome} replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
