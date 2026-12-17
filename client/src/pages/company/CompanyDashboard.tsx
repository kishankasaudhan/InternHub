import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Users, Award, PlusCircle } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { Application, InternshipRecord, Opportunity } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const CompanyDashboard: React.FC = () => {
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [interns, setInterns] = useState<InternshipRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    Promise.all([
      apiRequest<{ opportunities: Opportunity[] }>('/api/opportunities'),
      apiRequest<{ applications: Application[] }>('/api/applications'),
      apiRequest<{ internships: InternshipRecord[] }>('/api/internships'),
    ])
      .then(([o, a, i]) => {
        setOpps(o.opportunities);
        setApps(a.applications);
        setInterns(i.internships);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const closeOpp = async (id: number) => {
    await apiRequest(`/api/opportunities/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus: 'Closed' }),
    });
    load();
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading company portal...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Company & Industry Supervisor Portal</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Post internship roles, review applicants, confirm joining, and submit intern evaluations.
          </p>
        </div>
        <Link
          to="/company/post"
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 inline-flex items-center gap-2 w-fit"
        >
          <PlusCircle className="w-4 h-4" /> Post New Opportunity
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Posted Opportunities</span>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{opps.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Applicants</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{apps.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Interns</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{interns.length}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Your Posted Opportunities</h2>
          <Link to="/company/applicants" className="text-xs font-semibold text-blue-600 hover:underline">
            Review Applicants →
          </Link>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Role Title</th>
              <th className="px-5 py-3 font-medium">Mode / Stipend</th>
              <th className="px-5 py-3 font-medium">Deadline</th>
              <th className="px-5 py-3 font-medium">Applicants</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {opps.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5 text-xs font-bold text-slate-900">{o.title}</td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  {o.mode} • {o.stipend}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">{formatDate(o.deadline)}</td>
                <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">{o.applicant_count || 0}</td>
                <td className="px-5 py-3.5"><StatusBadge status={o.approval_status} /></td>
                <td className="px-5 py-3.5 text-right">
                  {o.approval_status === 'Approved' && (
                    <button
                      onClick={() => closeOpp(o.id)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Close Role
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
