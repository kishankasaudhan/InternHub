import React, { useEffect, useState } from 'react';
import { Upload, Download, FileText } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';
import { DocumentItem, InternshipRecord } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';

const CATEGORIES = [
  'Offer Letter',
  'Joining Report',
  'NOC',
  'Resume',
  'Progress Report',
  'Final Report',
  'Certificate',
];

export const DocumentsPage: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [internships, setInternships] = useState<InternshipRecord[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('NOC');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    const [dRes, iRes] = await Promise.all([
      apiRequest<{ documents: DocumentItem[] }>('/api/documents'),
      apiRequest<{ internships: InternshipRecord[] }>('/api/internships'),
    ]);
    setDocs(dRes.documents);
    setInternships(iRes.internships);
  };

  useEffect(() => {
    load().catch((e) => setErr(e.message));
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErr('Please choose a file (PDF, DOC, DOCX, PNG, or JPG, max 5 MB).');
      return;
    }
    setUploading(true);
    setMsg('');
    setErr('');
    try {
      const formData = new FormData();
      formData.append('title', title || file.name);
      formData.append('category', category);
      if (internships[0]) {
        formData.append('internshipId', String(internships[0].id));
      }
      formData.append('file', file);

      await apiRequest('/api/documents', {
        method: 'POST',
        body: formData,
      });
      setTitle('');
      setFile(null);
      setMsg('Document uploaded and submitted for coordinator verification.');
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Internship Documents</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Upload Offer Letters, NOCs, Joining Reports, Resumes, and Certificates (PDF/DOC/PNG/JPG, max 5 MB).
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{err}</div>}

      <form onSubmit={handleUpload} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Upload New Document</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Document Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Signed NOC Certificate"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Select File (Max 5 MB)</label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Upload Document'}
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Document</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Uploaded</th>
              <th className="px-5 py-3 font-medium">Verification</th>
              <th className="px-5 py-3 font-medium">Coordinator Remarks</th>
              <th className="px-5 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{doc.title}</p>
                      <p className="text-[11px] text-slate-500">{doc.file_name}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-700">{doc.category}</td>
                <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(doc.uploaded_at)}</td>
                <td className="px-5 py-3.5"><StatusBadge status={doc.status} /></td>
                <td className="px-5 py-3.5 text-xs text-slate-600">{doc.reviewer_comments || '—'}</td>
                <td className="px-5 py-3.5 text-right">
                  <a
                    href={doc.file_path}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" /> View
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
