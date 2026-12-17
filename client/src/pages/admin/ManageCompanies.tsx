import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';

interface CompanyRow {
  id: number;
  company_name: string;
  industry: string;
  location: string;
  contact_person: string;
  email: string;
  is_approved: boolean;
  opportunity_count: number;
}

export const ManageCompanies: React.FC = () => {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);

  const load = () => {
    apiRequest<{ companies: CompanyRow[] }>('/api/admin/companies').then((res) => setCompanies(res.companies));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleApprove = async (c: CompanyRow) => {
    await apiRequest(`/api/admin/companies/${c.id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ is_approved: !c.is_approved }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">Partner Companies</h1>
        <p className="text-sm text-slate-500 mt-0.5">Verify external organizations participating in campus internships.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Company</th>
              <th className="px-5 py-3 font-medium">Industry & Location</th>
              <th className="px-5 py-3 font-medium">Contact</th>
              <th className="px-5 py-3 font-medium">Opportunities</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {companies.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5 text-xs font-bold text-slate-900">{c.company_name}</td>
                <td className="px-5 py-3.5 text-xs text-slate-600">{c.industry} • {c.location}</td>
                <td className="px-5 py-3.5">
                  <p className="text-xs font-medium text-slate-800">{c.contact_person}</p>
                  <p className="text-[11px] text-slate-500">{c.email}</p>
                </td>
                <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">{c.opportunity_count}</td>
                <td className="px-5 py-3.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      c.is_approved ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {c.is_approved ? 'Approved' : 'Suspended'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    onClick={() => toggleApprove(c)}
                    className="px-3 py-1 rounded-md text-xs font-semibold border border-slate-300 hover:bg-slate-100"
                  >
                    {c.is_approved ? 'Suspend' : 'Approve'}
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
