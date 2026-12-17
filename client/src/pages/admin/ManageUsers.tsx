import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { apiRequest, formatDate } from '../../lib/api';

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'coordinator' | 'company' | 'admin';
  is_active: boolean;
  created_at: string;
  roll_no?: string;
  company_name?: string;
}

export const ManageUsers: React.FC = () => {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState<'student' | 'coordinator' | 'company' | 'admin'>('student');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => {
    apiRequest<{ users: AdminUserRow[] }>('/api/admin/users').then((res) => setUsers(res.users));
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role }),
      });
      setName('');
      setEmail('');
      setMsg('New user account created.');
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to create user.');
    }
  };

  const toggleActive = async (u: AdminUserRow) => {
    setErr('');
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      setMsg(`User ${u.email} ${!u.is_active ? 'activated' : 'deactivated'}.`);
      load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to update user.');
    }
  };

  const changeRole = async (id: number, newRole: string) => {
    await apiRequest(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ role: newRole }),
    });
    setMsg('User role updated.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h1 className="text-xl font-bold text-slate-900">User & Role Management</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Create accounts, assign roles, and activate or deactivate user access (REQ-3 & REQ-4).
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">{err}</div>}

      <form onSubmit={createUser} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Provision New Account</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminUserRow['role'])}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="student">Student</option>
            <option value="coordinator">Coordinator</option>
            <option value="company">Company</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" /> Create User
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Name & Email</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Created</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-5 py-3.5">
                  <p className="text-xs font-bold text-slate-900">{u.name}</p>
                  <p className="text-[11px] text-slate-500">{u.email}</p>
                </td>
                <td className="px-5 py-3.5">
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white capitalize"
                  >
                    <option value="student">student</option>
                    <option value="coordinator">coordinator</option>
                    <option value="company">company</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                <td className="px-5 py-3.5">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {u.is_active ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    onClick={() => toggleActive(u)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold ${
                      u.is_active
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {u.is_active ? 'Deactivate' : 'Activate'}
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
