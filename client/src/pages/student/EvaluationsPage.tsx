import React, { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { EvaluationItem } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const EvaluationsPage: React.FC = () => {
  const [evaluations, setEvaluations] = useState<EvaluationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ evaluations: EvaluationItem[] }>('/api/evaluations')
      .then((res) => setEvaluations(res.evaluations))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading evaluations...</div>;

  const totalScore = evaluations.reduce((sum, e) => sum + e.score, 0);
  const maxScore = evaluations.reduce((sum, e) => sum + e.max_score, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Evaluations & Grades</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Performance assessments submitted by your Industry Mentor and Faculty Coordinator.
          </p>
        </div>
        {evaluations.length > 0 && (
          <div className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-right">
            <p className="text-[11px] font-medium text-blue-700">Combined Score</p>
            <p className="text-lg font-bold text-blue-900">
              {totalScore} / {maxScore}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {evaluations.map((ev) => (
          <div key={ev.id} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  {ev.evaluator_type === 'company' ? 'Industry Mentor Review' : 'Faculty Evaluation'}
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">{ev.role_title}</h2>
                <p className="text-xs text-slate-500">
                  {ev.company_name} • Evaluator: {ev.evaluator_name}
                </p>
              </div>
              <StatusBadge status={`Grade ${ev.grade}`} />
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-slate-900">{ev.score}</span>
              <span className="text-sm text-slate-500">/ {ev.max_score} Marks</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
              "{ev.feedback}"
            </div>

            <p className="text-[11px] text-slate-400">Submitted on {formatDate(ev.submitted_at)}</p>
          </div>
        ))}

        {evaluations.length === 0 && (
          <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-8 text-center">
            <Award className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No evaluations submitted yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};
