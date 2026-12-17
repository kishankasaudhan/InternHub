import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, UserCheck, Calendar } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { InternshipRecord } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const MyInternship: React.FC = () => {
  const [internships, setInternships] = useState<InternshipRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiRequest<{ internships: InternshipRecord[] }>('/api/internships')
      .then((res) => setInternships(res.internships))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const confirmOngoing = async (id: number) => {
    await apiRequest(`/api/internships/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Ongoing' }),
    });
    setMsg('Internship joining confirmed and marked Ongoing.');
    load();
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading internship record...</div>;

  const active = internships[0];

  if (!active) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">No Active Internship Record</h2>
        <p className="text-sm text-slate-500 mt-1">
          Once a company or coordinator marks your application as Selected, your internship record will appear here.
        </p>
        <Link
          to="/student/opportunities"
          className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg"
        >
          Browse Opportunities
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">{active.role_title}</h1>
              <StatusBadge status={active.status} />
            </div>
            <p className="text-sm text-slate-600 mt-0.5">
              {active.company_name} • {active.company_location}
            </p>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(active.start_date)} to {formatDate(active.end_date)}
            </p>
          </div>
        </div>
        <div className="flex gap-2.5">
          {active.status === 'Joined' && (
            <button
              onClick={() => confirmOngoing(active.id)}
              className="px-3.5 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700"
            >
              Confirm Active Joining
            </button>
          )}
          <Link
            to="/student/attendance"
            className="px-3.5 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
          >
            Log Weekly Report
          </Link>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">Internship Milestones</h2>
          <div className="space-y-3">
            {(active.milestones_json || []).map((m, idx) => (
              <div key={idx} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{m.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Target Date: {formatDate(m.dueDate)}</p>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Assigned Mentors</h2>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">Industry Mentor</p>
            <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-slate-500" />
              {active.industry_mentor || 'Assigned Supervisor'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{active.company_name}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">Faculty Coordinator</p>
            <p className="text-sm font-bold text-slate-900 mt-1 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-slate-500" />
              {active.faculty_mentor}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">CSE Department • KIET</p>
          </div>
        </div>
      </div>
    </div>
  );
};
