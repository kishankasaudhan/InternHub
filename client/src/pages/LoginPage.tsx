import React, { useState } from 'react';
import { GraduationCap, Building2, ShieldCheck, UserCheck, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { User } from '../types';

interface LoginPageProps {
  onLogin: (token: string, user: User) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Student (Arjun Verma)',
    email: 'arjun.2428cse171@kiet.edu',
    role: 'student',
    icon: <GraduationCap className="w-4 h-4 text-blue-600" />,
  },
  {
    label: 'Coordinator (Dr. Neha Sharma)',
    email: 'neha.sharma@kiet.edu',
    role: 'coordinator',
    icon: <UserCheck className="w-4 h-4 text-indigo-600" />,
  },
  {
    label: 'Company (Wipro HR)',
    email: 'hr@wipro-campus.demo',
    role: 'company',
    icon: <Building2 className="w-4 h-4 text-teal-600" />,
  },
  {
    label: 'System Admin',
    email: 'admin@kiet.edu',
    role: 'admin',
    icon: <ShieldCheck className="w-4 h-4 text-rose-600" />,
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('arjun.2428cse171@kiet.edu');
  const [password, setPassword] = useState('password123');
  const [name, setName] = useState('');
  const [regRole, setRegRole] = useState<'student' | 'company'>('student');
  const [rollNo, setRollNo] = useState('');
  const [branch, setBranch] = useState('Computer Science & Engineering');
  const [cgpa, setCgpa] = useState('8.2');
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('Noida');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        onLogin(res.token, res.user);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email,
            password,
            role: regRole,
            rollNo,
            branch,
            cgpa: Number(cgpa),
            companyName,
            location,
          }),
        });
        onLogin(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: 'password123' }),
      });
      onLogin(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Left branding panel */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-lg">
                IH
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">InternHub</h1>
                <p className="text-xs text-blue-200">Internship Management System</p>
              </div>
            </div>
            <h2 className="text-2xl font-semibold leading-snug mb-3">
              A centralized platform for the complete internship lifecycle
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Connects Students, Faculty Coordinators, Partner Companies, and Administrators on a single
              role-based portal for applications, approvals, tracking, documents, and evaluations.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300 mb-3">
              1-Click Demo Sign-In (Password: password123)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => quickLogin(acc.email)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition-colors"
                >
                  <div className="p-1.5 rounded-lg bg-white">{acc.icon}</div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{acc.label}</p>
                    <p className="text-[11px] text-slate-300 truncate">{acc.email}</p>
                  </div>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-5">
              Group 6 • CSE 5C • KIET Deemed to be University
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="p-8 lg:p-10 flex flex-col justify-center">
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl mb-6 w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setEmail('');
                setPassword('');
                setError('');
              }}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
          </div>

          <h3 className="text-xl font-bold text-slate-900 mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create an InternHub account'}
          </h3>
          <p className="text-sm text-slate-500 mb-5">
            {mode === 'login'
              ? 'Enter your institutional or partner credentials.'
              : 'Register as a Student or Partner Company.'}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Account Role</label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as 'student' | 'company')}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="student">Student</option>
                      <option value="company">Company</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Keshav Kumar"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {regRole === 'student' ? (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Roll No</label>
                      <input
                        type="text"
                        required
                        value={rollNo}
                        onChange={(e) => setRollNo(e.target.value)}
                        placeholder="202401100200..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
                      <input
                        type="text"
                        required
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">CGPA</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="10"
                        required
                        value={cgpa}
                        onChange={(e) => setCgpa(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g., TCS Digital"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                      <input
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@kiet.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in...' : mode === 'login' ? 'Sign In to Portal' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
