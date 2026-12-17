import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Building2, ClipboardList, FileCheck, AlertCircle, BarChart3 } from 'lucide-react';
import { apiRequest } from '../../lib/api';

interface SummaryStats {
  total_students: number;
  approved_companies: number;
  active_opportunities: number;
  pending_opportunities: number;
  total_applications: number;
  total_internships: number;
  pending_documents: number;
}

export const CoordinatorDashboard: React.FC = () => {
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ summary: SummaryStats }>('/api/reports')
      .then((res) => setSummary(res.summary))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading coordinator dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Faculty Coordinator Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Verify opportunities, review student applications & documents, monitor interns, and export reports.
          </p>
        </div>
        <Link
          to="/coordinator/reports"
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 inline-flex items-center gap-2 w-fit"
        >
          <BarChart3 className="w-4 h-4" />
          Generate Reports
        </Link>
      </div>

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Enrolled Students</span>
              <Users className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{summary.total_students}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pending Opportunities</span>
              <AlertCircle className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{summary.pending_opportunities}</p>
            <Link to="/coordinator/opportunities" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
              Review now →
            </Link>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pending Documents</span>
              <FileCheck className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{summary.pending_documents}</p>
            <Link to="/coordinator/documents" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
              Verify docs →
            </Link>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Active Internships</span>
              <Building2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">{summary.total_internships}</p>
            <Link to="/coordinator/internships" className="text-xs text-blue-600 hover:underline mt-1 inline-block">
              Monitor & evaluate →
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/coordinator/opportunities" className="bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300">
          <ClipboardList className="w-6 h-6 text-blue-600 mb-2" />
          <h3 className="text-sm font-bold text-slate-900">Opportunity Approvals</h3>
          <p className="text-xs text-slate-500 mt-1">Approve or reject company postings before students apply.</p>
        </Link>
        <Link to="/coordinator/applications" className="bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300">
          <Users className="w-6 h-6 text-indigo-600 mb-2" />
          <h3 className="text-sm font-bold text-slate-900">Application Reviews</h3>
          <p className="text-xs text-slate-500 mt-1">Shortlist, approve, or reject student internship applications.</p>
        </Link>
        <Link to="/coordinator/documents" className="bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300">
          <FileCheck className="w-6 h-6 text-emerald-600 mb-2" />
          <h3 className="text-sm font-bold text-slate-900">Document Verification</h3>
          <p className="text-xs text-slate-500 mt-1">Approve NOCs, Offer Letters, and Joining Reports with comments.</p>
        </Link>
      </div>
    </div>
  );
};
