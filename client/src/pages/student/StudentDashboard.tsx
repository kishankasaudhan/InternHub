import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Clock, CheckCircle2, Award, ArrowRight, Bell, Calendar } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { Application, InternshipRecord, NotificationItem, Opportunity, StudentProfile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

interface DashboardData {
  profile: StudentProfile;
  stats: {
    totalApplications: number;
    underReview: number;
    shortlisted: number;
    selectedOffers: number;
    totalHoursLogged: number;
    approvedLogs: number;
    totalLogs: number;
    pendingDocs: number;
  };
  activeInternship: InternshipRecord | null;
  recentApplications: Application[];
  recommendedOpportunities: Opportunity[];
  notifications: NotificationItem[];
}

export const StudentDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<DashboardData>('/api/student/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading student dashboard...</div>;
  if (error || !data) return <div className="p-4 bg-rose-50 text-rose-700 rounded-xl text-sm">{error}</div>;

  const { profile, stats, activeInternship, recentApplications, recommendedOpportunities, notifications } = data;
  const targetHours = 480;
  const progressPct = Math.min(100, Math.round((stats.totalHoursLogged / targetHours) * 100));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Welcome back, {profile.name}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {profile.branch} • CGPA {profile.cgpa} • Faculty Mentor: {profile.faculty_mentor}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/student/attendance"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            Log Weekly Report
          </Link>
          <Link
            to="/student/opportunities"
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Browse Internships
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Applications</span>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.totalApplications}</p>
          <p className="text-xs text-slate-500 mt-1">Submitted this cycle</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Under Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.underReview}</p>
          <p className="text-xs text-slate-500 mt-1">Awaiting company / faculty</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Shortlisted</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.shortlisted}</p>
          <p className="text-xs text-slate-500 mt-1">Interview rounds active</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Selected Offers</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{stats.selectedOffers}</p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.pendingDocs} document(s) pending review
          </p>
        </div>
      </div>

      {/* Internship Progress & Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Internship Program Progress</h2>
              <p className="text-xs text-slate-500">
                {activeInternship
                  ? `${activeInternship.company_name} — ${activeInternship.role_title}`
                  : 'No active internship assigned yet'}
              </p>
            </div>
            {activeInternship && <StatusBadge status={activeInternship.status} />}
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5">
              <span>{stats.totalHoursLogged} / {targetHours} target hours logged</span>
              <span className="text-blue-600 font-bold">{progressPct}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-slate-100 text-xs">
            <div>
              <p className="text-slate-500">Approved Logs</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {stats.approvedLogs} / {stats.totalLogs} weeks
              </p>
            </div>
            <div>
              <p className="text-slate-500">Start Date</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {formatDate(activeInternship?.start_date)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Industry Mentor</p>
              <p className="font-semibold text-slate-900 mt-0.5 truncate">
                {activeInternship?.industry_mentor || '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900">Upcoming Deadlines</h2>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <div className="space-y-3">
            {(activeInternship?.milestones_json || []).slice(0, 3).map((m, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50">
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-semibold text-slate-800 truncate">{m.title}</p>
                  <p className="text-[11px] text-slate-500">Due {formatDate(m.dueDate)}</p>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
            {(!activeInternship || !activeInternship.milestones_json?.length) && (
              <p className="text-xs text-slate-500">No active milestones scheduled.</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Applications & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Applications</h2>
            <Link to="/student/applications" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="pb-2.5 font-medium">Company & Role</th>
                  <th className="pb-2.5 font-medium">Applied</th>
                  <th className="pb-2.5 font-medium">Stage</th>
                  <th className="pb-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-slate-900 text-xs">{app.company_name}</p>
                      <p className="text-xs text-slate-500">{app.opportunity_title}</p>
                    </td>
                    <td className="py-3 text-xs text-slate-500 whitespace-nowrap">{formatDate(app.applied_at)}</td>
                    <td className="py-3 text-xs text-slate-700">{app.current_stage}</td>
                    <td className="py-3"><StatusBadge status={app.status} /></td>
                  </tr>
                ))}
                {recentApplications.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                      You have not submitted any applications yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" /> Notifications
            </h2>
            <Link to="/notifications" className="text-xs font-semibold text-blue-600 hover:underline">
              Mark all read
            </Link>
          </div>
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3 rounded-lg border text-xs ${
                  n.is_read ? 'bg-white border-slate-100' : 'bg-blue-50/50 border-blue-100'
                }`}
              >
                <p className="font-semibold text-slate-800">{n.title}</p>
                <p className="text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Internships */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Recommended Internships</h2>
          <Link to="/student/opportunities" className="text-xs font-semibold text-blue-600 hover:underline">
            Explore all
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {recommendedOpportunities.map((opp) => (
            <div key={opp.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-blue-300 transition-colors">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-blue-600 truncate">{opp.company_name}</span>
                  <StatusBadge status={opp.mode} />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{opp.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{opp.duration} • {opp.stipend}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">Due {formatDate(opp.deadline)}</span>
                <Link
                  to="/student/opportunities"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Apply →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
