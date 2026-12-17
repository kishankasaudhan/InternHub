import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { Opportunity } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const OpportunityApprovals: React.FC = () => {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ opportunities: Opportunity[] }>('/api/opportunities')
      .then((res) => setOpportunities(res.opportunities))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: number, approvalStatus: 'Approved' | 'Rejected' | 'Closed') => {
    await apiRequest(`/api/opportunities/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus }),
    });
    setMsg(`Opportunity #${id} marked ${approvalStatus}.`);
    load();
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading opportunities...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Opportunity Approvals</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review company-submitted internship postings before publishing them to students.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Company & Role</th>
              <th className="px-5 py-3 font-medium">Mode / Stipend</th>
              <th className="px-5 py-3 font-medium">Eligibility</th>
              <th className="px-5 py-3 font-medium">Deadline</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {opportunities.map((opp) => (
              <tr key={opp.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5">
                  <p className="text-xs font-bold text-slate-900">{opp.title}</p>
                  <p className="text-xs text-slate-500">{opp.company_name}</p>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-700">
                  {opp.mode} • {opp.stipend}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  CGPA ≥ {opp.min_cgpa}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">{formatDate(opp.deadline)}</td>
                <td className="px-5 py-3.5"><StatusBadge status={opp.approval_status} /></td>
                <td className="px-5 py-3.5 text-right space-x-2">
                  {opp.approval_status !== 'Approved' && (
                    <button
                      onClick={() => updateStatus(opp.id, 'Approved')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {opp.approval_status !== 'Rejected' && (
                    <button
                      onClick={() => updateStatus(opp.id, 'Rejected')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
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
