import React, { useEffect, useState } from 'react';
import { History, X } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { Application } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

interface HistoryEntry {
  id: number;
  old_status: string | null;
  new_status: string;
  changed_by_name: string | null;
  note: string;
  changed_at: string;
}

export const StudentApplications: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyModal, setHistoryModal] = useState<{ app: Application; entries: HistoryEntry[] } | null>(null);

  useEffect(() => {
    apiRequest<{ applications: Application[] }>('/api/applications')
      .then((res) => setApplications(res.applications))
      .finally(() => setLoading(false));
  }, []);

  const openHistory = async (app: Application) => {
    const res = await apiRequest<{ history: HistoryEntry[] }>(`/api/applications/${app.id}/history`);
    setHistoryModal({ app, entries: res.history });
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading applications...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">My Applications</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Track application stages, reviewer decisions, and full status history.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">App ID</th>
                <th className="px-5 py-3 font-medium">Company & Role</th>
                <th className="px-5 py-3 font-medium">Applied On</th>
                <th className="px-5 py-3 font-medium">Stipend</th>
                <th className="px-5 py-3 font-medium">Current Stage</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 text-xs font-mono font-semibold text-slate-700">{app.app_code}</td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-slate-900">{app.company_name}</p>
                    <p className="text-xs text-slate-500">{app.opportunity_title}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{formatDate(app.applied_at)}</td>
                  <td className="px-5 py-3.5 text-xs font-medium text-slate-700">{app.stipend}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">{app.current_stage}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={app.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => openHistory(app)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <History className="w-3.5 h-3.5" /> Timeline
                    </button>
                  </td>
                </tr>
              ))}
              {applications.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                    No applications found. Browse opportunities to apply.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {historyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{historyModal.app.app_code} Timeline</h3>
                <p className="text-xs text-slate-500">{historyModal.app.opportunity_title}</p>
              </div>
              <button onClick={() => setHistoryModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              {historyModal.entries.map((entry) => (
                <div key={entry.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <StatusBadge status={entry.new_status} />
                    <span className="text-slate-400">{formatDate(entry.changed_at)}</span>
                  </div>
                  <p className="text-slate-700 mt-1">{entry.note}</p>
                  {entry.changed_by_name && (
                    <p className="text-[11px] text-slate-400 mt-1">Updated by {entry.changed_by_name}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
