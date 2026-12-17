import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Building2, ShieldAlert, BarChart3 } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export const AdminDashboard: React.FC = () => {
  const [counts, setCounts] = useState({ users: 0, companies: 0, internships: 0, logs: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ users: unknown[] }>('/api/admin/users'),
      apiRequest<{ companies: unknown[] }>('/api/admin/companies'),
      apiRequest<{ summary: { total_internships: number } }>('/api/reports'),
      apiRequest<{ logs: unknown[] }>('/api/admin/audit-logs'),
    ])
      .then(([u, c, r, l]) => {
        setCounts({
          users: u.users.length,
          companies: c.companies.length,
          internships: r.summary.total_internships,
          logs: l.logs.length,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading admin dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h1 className="text-xl font-bold text-slate-900">System Administrator Portal</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage user accounts, role permissions, partner companies, system reports, and security audit logs.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/users" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-300">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Accounts</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.users}</p>
          <p className="text-xs text-blue-600 mt-1">Manage users & roles →</p>
        </Link>
        <Link to="/admin/companies" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-300">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Partner Companies</span>
            <Building2 className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.companies}</p>
          <p className="text-xs text-blue-600 mt-1">Verify organizations →</p>
        </Link>
        <Link to="/coordinator/reports" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-300">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Internship Records</span>
            <BarChart3 className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.internships}</p>
          <p className="text-xs text-blue-600 mt-1">Institution reports →</p>
        </Link>
        <Link to="/admin/audit-logs" className="bg-white rounded-xl border border-slate-200 p-4 hover:border-blue-300">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Security Audit Events</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{counts.logs}</p>
          <p className="text-xs text-blue-600 mt-1">Inspect audit trail →</p>
        </Link>
      </div>
    </div>
  );
};
