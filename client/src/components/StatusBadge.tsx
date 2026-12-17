import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Ongoing: 'bg-blue-50 text-blue-700 border-blue-200',
  Joined: 'bg-blue-50 text-blue-700 border-blue-200',
  Shortlisted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Under Review': 'bg-amber-50 text-amber-700 border-amber-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Submitted: 'bg-amber-50 text-amber-700 border-amber-200',
  Applied: 'bg-slate-100 text-slate-700 border-slate-200',
  Upcoming: 'bg-amber-50 text-amber-700 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Terminated: 'bg-rose-50 text-rose-700 border-rose-200',
  Closed: 'bg-slate-100 text-slate-600 border-slate-200',
  Remote: 'bg-teal-50 text-teal-700 border-teal-200',
  Hybrid: 'bg-sky-50 text-sky-700 border-sky-200',
  'On-site': 'bg-violet-50 text-violet-700 border-violet-200',
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className = '',
}) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {status}
    </span>
  );
};
