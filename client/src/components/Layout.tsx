import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User as UserIcon,
  Briefcase,
  FileCheck,
  CalendarClock,
  FolderOpen,
  Award,
  Bell,
  LogOut,
  CheckCircle2,
  ClipboardList,
  BarChart3,
  PlusCircle,
  Users,
  Building2,
  ShieldAlert,
  Search,
  Menu,
  X,
} from 'lucide-react';
import { User } from '../types';
import { apiRequest } from '../lib/api';

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export const Layout: React.FC<LayoutProps> = ({ user, onLogout, children }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest<{ unreadCount: number }>('/api/notifications')
      .then((d) => setUnreadCount(d.unreadCount || 0))
      .catch(() => {});
  }, [user.id]);

  const roleLabels: Record<string, string> = {
    student: 'Student Portal • Sem V',
    coordinator: 'Coordinator Portal • Faculty',
    company: 'Company Portal • Recruiter',
    admin: 'Admin Portal • System',
  };

  const navByRole: Record<string, NavItem[]> = {
    student: [
      { to: '/student', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { to: '/student/profile', label: 'My Profile', icon: <UserIcon className="w-4 h-4" /> },
      { to: '/student/opportunities', label: 'Browse Internships', icon: <Briefcase className="w-4 h-4" /> },
      { to: '/student/applications', label: 'My Applications', icon: <ClipboardList className="w-4 h-4" /> },
      { to: '/student/internship', label: 'My Internship', icon: <CheckCircle2 className="w-4 h-4" /> },
      { to: '/student/attendance', label: 'Attendance & Progress', icon: <CalendarClock className="w-4 h-4" /> },
      { to: '/student/documents', label: 'Documents', icon: <FolderOpen className="w-4 h-4" /> },
      { to: '/student/evaluations', label: 'Evaluations', icon: <Award className="w-4 h-4" /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    ],
    coordinator: [
      { to: '/coordinator', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { to: '/coordinator/opportunities', label: 'Opportunity Approvals', icon: <CheckCircle2 className="w-4 h-4" /> },
      { to: '/coordinator/applications', label: 'Application Reviews', icon: <ClipboardList className="w-4 h-4" /> },
      { to: '/coordinator/documents', label: 'Document Verification', icon: <FileCheck className="w-4 h-4" /> },
      { to: '/coordinator/internships', label: 'Monitor & Evaluate', icon: <CalendarClock className="w-4 h-4" /> },
      { to: '/coordinator/reports', label: 'Reports & Export', icon: <BarChart3 className="w-4 h-4" /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    ],
    company: [
      { to: '/company', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { to: '/company/post', label: 'Post Opportunity', icon: <PlusCircle className="w-4 h-4" /> },
      { to: '/company/applicants', label: 'Review Applicants', icon: <ClipboardList className="w-4 h-4" /> },
      { to: '/company/interns', label: 'Interns & Evaluations', icon: <Award className="w-4 h-4" /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    ],
    admin: [
      { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { to: '/admin/users', label: 'User Management', icon: <Users className="w-4 h-4" /> },
      { to: '/admin/companies', label: 'Companies', icon: <Building2 className="w-4 h-4" /> },
      { to: '/coordinator/reports', label: 'System Reports', icon: <BarChart3 className="w-4 h-4" /> },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: <ShieldAlert className="w-4 h-4" /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    ],
  };

  const navItems = navByRole[user.role] || [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user.role === 'student') {
      navigate(`/student/opportunities?q=${encodeURIComponent(globalSearch)}`);
    }
  };

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Dark Navy Sidebar matching Slides 7-8 */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
                IH
              </div>
              <span className="text-lg font-bold tracking-tight text-white">InternHub</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">KIET Group of Institutions</p>
          </div>
          <button
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setMobileOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === `/${user.role}`}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                {item.icon}
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="bg-blue-500 text-white text-[11px] font-semibold px-1.5 py-0.5 rounded-full">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-3 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search internships, companies, or skills..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              {roleLabels[user.role]}
            </span>
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="text-right hidden md:block">
                <p className="text-sm font-semibold text-slate-800 leading-tight">{user.name}</p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-semibold text-xs flex items-center justify-center">
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
