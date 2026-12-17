import React, { useEffect, useState } from 'react';
import { Check, X, Download } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { DocumentItem } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

export const DocumentReviews: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiRequest<{ documents: DocumentItem[] }>('/api/documents')
      .then((res) => setDocs(res.documents))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (id: number, status: 'Approved' | 'Rejected') => {
    await apiRequest(`/api/documents/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        reviewerComments: comments[id] || (status === 'Approved' ? 'Verified and approved.' : 'Please re-upload.'),
      }),
    });
    setMsg(`Document #${id} marked ${status}.`);
    load();
  };

  if (loading) return <div className="text-sm text-slate-500 py-8">Loading documents...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Document Verification</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Verify student-submitted Offer Letters, NOCs, Joining Reports, and Certificates.
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Document</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Reviewer Comment</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5">
                  <p className="text-xs font-bold text-slate-900">{doc.student_name}</p>
                  <p className="text-[11px] text-slate-500">{doc.roll_no}</p>
                </td>
                <td className="px-5 py-3.5">
                  <p className="text-xs font-semibold text-slate-800">{doc.title}</p>
                  <a
                    href={doc.file_path}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline mt-0.5"
                  >
                    <Download className="w-3 h-3" /> {doc.file_name} ({formatDate(doc.uploaded_at)})
                  </a>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-700">{doc.category}</td>
                <td className="px-5 py-3.5"><StatusBadge status={doc.status} /></td>
                <td className="px-5 py-3.5">
                  <input
                    type="text"
                    value={comments[doc.id] ?? doc.reviewer_comments ?? ''}
                    onChange={(e) => setComments({ ...comments, [doc.id]: e.target.value })}
                    placeholder="Add review note..."
                    className="w-44 px-2.5 py-1 text-xs border border-slate-300 rounded-md"
                  />
                </td>
                <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    onClick={() => review(doc.id, 'Approved')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    <Check className="w-3 h-3" /> Approve
                  </button>
                  <button
                    onClick={() => review(doc.id, 'Rejected')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                  >
                    <X className="w-3 h-3" /> Reject
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
