import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Citizen (Aarav)', email: 'aarav.sharma@civicai.demo', password: 'Citizen@123', role: 'citizen' },
  { label: 'Municipal Admin', email: 'admin@civicai.demo', password: 'Admin@123', role: 'admin' },
  { label: 'Roads Officer', email: 'roads.officer@civicai.demo', password: 'Officer@123', role: 'officer' },
  { label: 'Drainage Officer', email: 'drainage.officer@civicai.demo', password: 'Officer@123', role: 'officer' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const routeByRole = (role) => {
    if (role === 'admin') return '/admin';
    if (role === 'officer') return '/officer';
    return '/citizen';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(email, password);
      navigate(routeByRole(loggedInUser.role));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(acc.email, acc.password);
      navigate(routeByRole(loggedInUser.role));
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed. Ensure backend & database are running.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-900 p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_rgba(20,184,166,0.22),_transparent_55%)]" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Back to CivicAI Portal
          </Link>
          <div className="mt-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500 text-slate-950">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">CivicAI</h1>
              <p className="text-xs uppercase tracking-widest text-teal-400">Smart Civic Governance</p>
            </div>
          </div>
          <h2 className="mt-10 text-3xl font-bold leading-snug">
            Role-based access for Citizens, Municipal Administrators, and Field Officers.
          </h2>
          <p className="mt-4 text-sm text-slate-300 max-w-md leading-relaxed">
            Sign in to submit geo-tagged civic issues, inspect live Scikit-learn AI classifications, manage duplicate
            alerts, and upload verified resolution proof.
          </p>
        </div>

        <div className="relative rounded-2xl border border-slate-800 bg-slate-800/50 p-5 text-xs text-slate-300 space-y-2">
          <p className="font-semibold text-teal-300 uppercase tracking-wider">Security & Privacy Enforced</p>
          <p>JWT bearer authentication • bcrypt password hashing • Strict role-based complaint isolation</p>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Link>
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Sign in to CivicAI</h2>
            <p className="mt-1 text-sm text-slate-500">
              New citizen?{' '}
              <Link to="/register" className="font-semibold text-teal-700 hover:underline">
                Create an account
              </Link>
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <UserCheck className="h-4 w-4 text-teal-600" />
              One-Click Demo Role Access (Viva / Testing)
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemoLogin(acc)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-teal-400 hover:bg-teal-50/40 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-900">{acc.label}</p>
                  <p className="truncate text-[11px] text-slate-500">{acc.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
