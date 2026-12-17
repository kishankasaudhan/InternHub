import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, MapPin, Clock, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { Opportunity } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const BrowseOpportunities: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [mode, setMode] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadOpportunities = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (mode !== 'All') qs.set('mode', mode);
      const res = await apiRequest<{ opportunities: Opportunity[] }>(`/api/opportunities?${qs}`);
      setOpportunities(res.opportunities);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load opportunities' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOpportunities();
  }, [mode]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOpp) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({ opportunityId: selectedOpp.id, coverNote }),
      });
      setFeedback({ type: 'ok', text: `Successfully applied to ${selectedOpp.title} at ${selectedOpp.company_name}!` });
      setSelectedOpp(null);
      setCoverNote('');
      loadOpportunities();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Application failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Browse Approved Internships</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Filter opportunities by work mode or search by role, company, and skills.
        </p>

        <div className="mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
            {['All', 'Remote', 'Hybrid', 'On-site'].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOpportunities();
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by keyword or skill..."
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500 py-8">Loading opportunities...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities.map((opp) => (
            <div
              key={opp.id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="text-xs font-semibold text-blue-600">{opp.company_name}</p>
                    <h3 className="text-base font-bold text-slate-900 mt-0.5">{opp.title}</h3>
                  </div>
                  <StatusBadge status={opp.mode} />
                </div>

                <p className="text-xs text-slate-600 mt-2 line-clamp-3">{opp.description}</p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(opp.skills_required || []).map((skill) => (
                    <span key={skill} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{opp.location}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{opp.duration} • {opp.stipend}</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Min CGPA: {opp.min_cgpa} • Deadline: {formatDate(opp.deadline)}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {opp.already_applied ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" /> Applied ({opp.application_status})
                  </span>
                ) : opp.is_expired ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600">
                    <AlertCircle className="w-4 h-4" /> Deadline Expired
                  </span>
                ) : !opp.is_eligible ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                    <AlertCircle className="w-4 h-4" /> Not Eligible
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-emerald-600">Eligible to Apply</span>
                )}

                <button
                  disabled={Boolean(opp.already_applied || opp.is_expired || !opp.is_eligible)}
                  onClick={() => setSelectedOpp(opp)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
                >
                  {opp.already_applied ? 'Applied' : 'Apply Now'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-slate-900">Apply for {selectedOpp.title}</h3>
              <button onClick={() => setSelectedOpp(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {selectedOpp.company_name} • {selectedOpp.mode} • {selectedOpp.duration} • {selectedOpp.stipend}
            </p>
            <form onSubmit={handleApply} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Statement of Interest / Cover Note
                </label>
                <textarea
                  rows={4}
                  required
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Highlight your relevant skills, projects, and availability..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOpp(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
