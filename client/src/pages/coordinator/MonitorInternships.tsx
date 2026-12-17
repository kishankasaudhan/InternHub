import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { AttendanceLog, InternshipRecord } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const MonitorInternships: React.FC = () => {
  const [internships, setInternships] = useState<InternshipRecord[]>([]);
  const [selected, setSelected] = useState<InternshipRecord | null>(null);
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [score, setScore] = useState('44');
  const [feedback, setFeedback] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const loadInternships = async () => {
    setLoading(true);
    const res = await apiRequest<{ internships: InternshipRecord[] }>('/api/internships');
    setInternships(res.internships);
    if (res.internships.length > 0 && !selected) {
      selectInternship(res.internships[0]);
    }
    setLoading(false);
  };

  const selectInternship = async (ir: InternshipRecord) => {
    setSelected(ir);
    const res = await apiRequest<{ logs: AttendanceLog[] }>(`/api/internships/${ir.id}/logs`);
    setLogs(res.logs);
  };

  useEffect(() => {
    loadInternships();
  }, []);

  const reviewLog = async (logId: number, mentorStatus: 'Approved' | 'Rejected') => {
    await apiRequest(`/api/internships/logs/${logId}/review`, {
      method: 'PATCH',
      body: JSON.stringify({
        mentorStatus,
        mentorRemarks: mentorStatus === 'Approved' ? 'Progress verified.' : 'Needs more detail.',
      }),
    });
    setMsg(`Week log marked ${mentorStatus}.`);
    if (selected) selectInternship(selected);
  };

  const updateInternshipStatus = async (id: number, status: string) => {
    await apiRequest(`/api/internships/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMsg(`Internship status updated to ${status}.`);
    loadInternships();
  };

  const submitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await apiRequest('/api/evaluations', {
      method: 'POST',
      body: JSON.stringify({
        internshipId: selected.id,
        score: Number(score),
        feedback,
      }),
    });
    setFeedback('');
    setMsg(`Evaluation submitted for ${selected.student_name}.`);
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading internships...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Monitor Internships & Evaluations</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review weekly attendance/progress logs, update completion status, and submit evaluations.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 h-fit">
          <h2 className="text-sm font-bold text-slate-900 px-1">Active & Past Interns</h2>
          {internships.map((ir) => (
            <button
              key={ir.id}
              onClick={() => selectInternship(ir)}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                selected?.id === ir.id ? 'bg-blue-50 border-blue-300' : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-900">{ir.student_name}</p>
                <StatusBadge status={ir.status} />
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{ir.role_title}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {ir.company_name} • {ir.total_hours || 0} hrs logged
              </p>
            </button>
          ))}
          {internships.length === 0 && (
            <p className="text-xs text-slate-500 p-3">No internship records found.</p>
          )}
        </div>

        {selected && (
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selected.student_name} ({selected.roll_no})
                </h2>
                <p className="text-xs text-slate-500">
                  {selected.role_title} at {selected.company_name} • {formatDate(selected.start_date)} – {formatDate(selected.end_date)}
                </p>
              </div>
              <select
                value={selected.status}
                onChange={(e) => updateInternshipStatus(selected.id, e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                <option value="Joined">Joined</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="Terminated">Terminated</option>
              </select>
            </div>

            {/* Weekly Logs Review */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Weekly Progress Logs</h3>
              <div className="space-y-2.5">
                {logs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">Week {log.week_number}</span>
                        <span className="text-[11px] text-slate-500">
                          {log.hours_logged} hrs • {log.days_present} days
                        </span>
                        <StatusBadge status={log.mentor_status} />
                      </div>
                      <p className="text-xs text-slate-700 mt-1">{log.deliverable}</p>
                    </div>
                    {log.mentor_status !== 'Approved' && (
                      <button
                        onClick={() => reviewLog(log.id, 'Approved')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1 shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                  </div>
                ))}
                {logs.length === 0 && <p className="text-xs text-slate-500">No weekly logs submitted yet.</p>}
              </div>
            </div>

            {/* Submit Evaluation */}
            <form onSubmit={submitEvaluation} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600" /> Submit Evaluation (out of 50)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Score (0–50)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    required
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Feedback & Remarks</label>
                  <input
                    type="text"
                    required
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Technical proficiency, attendance, and final viva performance..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
              >
                Save Evaluation
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
