import React, { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../lib/api';
import { Application } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const ApplicationReviews: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ applications: Application[] }>('/api/applications')
      .then((res) => setApplications(res.applications))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleStatus = async (appId: number, status: string) => {
    await apiRequest(`/api/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        reviewerNotes: `Updated to ${status} via review portal`,
      }),
    });
    setMsg(
      status === 'Selected'
        ? `Application marked Selected and Internship Record automatically initialized!`
        : `Application status updated to ${status}.`
    );
    load();
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading applications...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Application Reviews</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review student applications. Marking an application as "Selected" automatically creates an Internship Record.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Opportunity</th>
              <th className="px-5 py-3 font-medium">CGPA</th>
              <th className="px-5 py-3 font-medium">Applied</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Update Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {applications.map((app) => (
              <tr key={app.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5">
                  <p className="text-xs font-bold text-slate-900">{app.student_name}</p>
                  <p className="text-[11px] text-slate-500">{app.roll_no} • {app.branch}</p>
                </td>
                <td className="px-5 py-3.5">
                  <p className="text-xs font-semibold text-slate-800">{app.opportunity_title}</p>
                  <p className="text-[11px] text-slate-500">{app.company_name}</p>
                </td>
                <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">{app.cgpa}</td>
                <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(app.applied_at)}</td>
                <td className="px-5 py-3.5"><StatusBadge status={app.status} /></td>
                <td className="px-5 py-3.5 text-right">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatus(app.id, e.target.value)}
                    className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Applied" disabled>Applied</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Selected">Selected (Create Internship)</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
