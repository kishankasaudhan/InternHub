import React, { useEffect, useState } from 'react';
import { Plus, Clock, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { AttendanceLog, InternshipRecord } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const AttendanceProgress: React.FC = () => {
  const [internship, setInternship] = useState<InternshipRecord | null>(null);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [weekNumber, setWeekNumber] = useState('11');
  const [hoursLogged, setHoursLogged] = useState('40');
  const [daysPresent, setDaysPresent] = useState('5');
  const [deliverable, setDeliverable] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const irRes = await apiRequest<{ internships: InternshipRecord[] }>('/api/internships');
      const active = irRes.internships[0] || null;
      setInternship(active);
      if (active) {
        const logRes = await apiRequest<{ logs: AttendanceLog[] }>(`/api/internships/${active.id}/logs`);
        setLogs(logRes.logs);
        if (logRes.logs.length > 0) {
          setWeekNumber(String(logRes.logs[0].week_number + 1));
        }
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!internship) return;
    setSubmitting(true);
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/internships/${internship.id}/logs`, {
        method: 'POST',
        body: JSON.stringify({
          weekNumber: Number(weekNumber),
          hoursLogged: Number(hoursLogged),
          daysPresent: Number(daysPresent),
          deliverable,
        }),
      });
      setDeliverable('');
      setMsg('Weekly progress log submitted for mentor review.');
      loadData();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to submit log.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading attendance & progress...</div>;

  if (!internship) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600">
        Attendance & weekly logs become available once you have an active internship record.
      </div>
    );
  }

  const totalHours = logs.reduce((s, l) => s + l.hours_logged, 0);
  const totalDays = logs.reduce((s, l) => s + l.days_present, 0);
  const approvedCount = logs.filter((l) => l.mentor_status === 'Approved').length;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Attendance & Weekly Progress</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {internship.company_name} — {internship.role_title}
        </p>

        <div className="grid grid-cols-3 gap-4 mt-5">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Total Days Present</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{totalDays} days</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-600" /> Total Hours Logged
            </p>
            <p className="text-xl font-bold text-slate-900 mt-1">{totalHours} hrs</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Approved Logs
            </p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {approvedCount} / {logs.length}
            </p>
          </div>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{err}</div>}

      {/* Submit Weekly Log */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Submit Weekly Log</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Week #</label>
            <input
              type="number"
              min={1}
              required
              value={weekNumber}
              onChange={(e) => setWeekNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Hours Logged</label>
            <input
              type="number"
              min={1}
              max={80}
              required
              value={hoursLogged}
              onChange={(e) => setHoursLogged(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Days Present</label>
            <input
              type="number"
              min={0}
              max={7}
              required
              value={daysPresent}
              onChange={(e) => setDaysPresent(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">Key Deliverable / Tasks Completed</label>
            <input
              type="text"
              required
              value={deliverable}
              onChange={(e) => setDeliverable(e.target.value)}
              placeholder="e.g., Implemented JWT RBAC middleware and PostgreSQL migrations"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {submitting ? 'Submitting...' : 'Submit Weekly Log'}
        </button>
      </form>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Week</th>
              <th className="px-5 py-3 font-medium">Deliverable</th>
              <th className="px-5 py-3 font-medium">Attendance</th>
              <th className="px-5 py-3 font-medium">Hours</th>
              <th className="px-5 py-3 font-medium">Mentor Status</th>
              <th className="px-5 py-3 font-medium">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5 text-xs font-bold text-slate-900">Week {log.week_number}</td>
                <td className="px-5 py-3.5 text-xs text-slate-700">{log.deliverable}</td>
                <td className="px-5 py-3.5 text-xs text-slate-600">{log.days_present} days</td>
                <td className="px-5 py-3.5 text-xs font-medium text-slate-700">{log.hours_logged} hrs</td>
                <td className="px-5 py-3.5"><StatusBadge status={log.mentor_status} /></td>
                <td className="px-5 py-3.5 text-xs text-slate-500">{log.mentor_remarks || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
