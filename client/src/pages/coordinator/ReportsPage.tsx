import React, { useEffect, useState } from 'react';
import { Download, Filter } from 'lucide-react';
import { apiRequest, formatDate, getStoredToken } from '../../lib/api';
import { StatusBadge } from '../../components/StatusBadge';

interface ReportRecord {
  id: number;
  student_name: string;
  roll_no: string;
  branch: string;
  batch: string;
  cgpa: string;
  company_name: string;
  role_title: string;
  start_date: string;
  end_date: string;
  status: string;
  avg_score: string;
}

interface FilterOptions {
  branches: string[];
  batches: string[];
  companies: string[];
}

export const ReportsPage: React.FC = () => {
  const [records, setRecords] = useState<ReportRecord[]>([]);
  const [options, setOptions] = useState<FilterOptions>({ branches: [], batches: [], companies: [] });
  const [branch, setBranch] = useState('All');
  const [batch, setBatch] = useState('All');
  const [company, setCompany] = useState('All');
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    const qs = new URLSearchParams({ branch, batch, company, status });
    const res = await apiRequest<{ records: ReportRecord[]; filterOptions: FilterOptions }>(
      `/api/reports?${qs}`
    );
    setRecords(res.records);
    setOptions(res.filterOptions);
    setLoading(false);
  };

  useEffect(() => {
    fetchReport();
  }, [branch, batch, company, status]);

  const exportCsv = () => {
    const token = getStoredToken();
    const qs = new URLSearchParams({ branch, batch, company, status, format: 'csv', token: token || '' });
    window.open(`/api/reports?${qs}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Internship Reports & Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Filter records by department, batch, company, or status and export as CSV.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 inline-flex items-center gap-2 w-fit"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <Filter className="w-4 h-4 text-slate-400" />
        <select
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Branches</option>
          {options.branches.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <select
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Batches</option>
          {options.batches.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        <select
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Companies</option>
          {options.companies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Joined">Joined</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
          <option value="Terminated">Terminated</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Generating report...</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-5 py-3 font-medium">Branch / Batch</th>
                <th className="px-5 py-3 font-medium">Company & Role</th>
                <th className="px-5 py-3 font-medium">Duration</th>
                <th className="px-5 py-3 font-medium">Avg Score</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-slate-900">{r.student_name}</p>
                    <p className="text-[11px] text-slate-500">{r.roll_no} • CGPA {r.cgpa}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">
                    {r.branch} ({r.batch})
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-slate-800">{r.company_name}</p>
                    <p className="text-[11px] text-slate-500">{r.role_title}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {formatDate(r.start_date)} – {formatDate(r.end_date)}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">{r.avg_score} / 50</td>
                  <td className="px-5 py-3.5"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-500">
                    No matching internship records found for the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
