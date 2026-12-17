import React, { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../lib/api';

interface AuditRow {
  id: number;
  user_email: string | null;
  action: string;
  entity_type: string | null;
  details: string;
  created_at: string;
}

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    apiRequest<{ logs: AuditRow[] }>('/api/admin/audit-logs').then((res) => setLogs(res.logs));
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Security Audit Logs</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Immutable log of authentication events, approvals, status changes, and admin actions (SRS 5.3).
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Timestamp</th>
              <th className="px-5 py-3 font-medium">Actor</th>
              <th className="px-5 py-3 font-medium">Action</th>
              <th className="px-5 py-3 font-medium">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">{formatDate(l.created_at)}</td>
                <td className="px-5 py-3 text-xs font-medium text-slate-700">{l.user_email || 'System'}</td>
                <td className="px-5 py-3 text-xs font-mono font-semibold text-blue-700">{l.action}</td>
                <td className="px-5 py-3 text-xs text-slate-600">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
