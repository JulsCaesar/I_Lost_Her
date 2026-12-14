import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import type { FieldErrors } from '../types';
import { getDefaultHomeRoute } from '../utils/auth';

export function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as {
    from?: { pathname?: string; search?: string };
    promptMessage?: string;
  } | null;
  const fromPath = locationState?.from?.pathname
    ? `${locationState.from.pathname}${locationState.from.search || ''}`
    : '';
  const promptMessage = locationState?.promptMessage || '';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  if (user) {
    const target = fromPath && fromPath !== '/' ? fromPath : getDefaultHomeRoute(user);
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});

    if (!username.trim() || !password) {
      setErrorMsg('Please enter both your username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedIn = await login(username.trim(), password);
      showToast(`Welcome back, ${signedIn.full_name}!`, 'success');
      const target = fromPath && fromPath !== '/' ? fromPath : getDefaultHomeRoute(signedIn);
      navigate(target, { replace: true });
    } catch (err) {
      const parsed = extractApiError(err);
      setErrorMsg(parsed.message);
      setFieldErrors(parsed.errors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0455e2] via-[#0746b8] to-[#022a75] p-4">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">
        <div className="flex flex-col justify-between bg-[#0455e2] p-7 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <img
              src="/osas-logo.jpg"
              alt="OSAS Logo"
              className="h-14 w-14 rounded-full bg-white object-cover ring-2 ring-white/40"
            />
            <div>
              <p className="text-xs font-semibold tracking-wider text-blue-100 uppercase">
                Office of Student Affairs &amp; Services
              </p>
              <h1 className="text-xl font-bold">Lost &amp; Found Portal</h1>
            </div>
          </div>

          <div className="my-5 space-y-3">
            <h2 className="text-xl font-bold leading-snug sm:text-2xl">
              Centralized campus item intake, tracking, and verified claim processing.
            </h2>
            <p className="text-sm leading-relaxed text-blue-100">
              Sign in with your portal credentials to log found items, verify ownership claims,
              and monitor real-time department analytics.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-xs text-blue-50">
            Authorized OSAS staff and registered campus users can sign in or create an account to
            access the portal.
          </div>
        </div>

        <div className="p-7 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Sign In</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your account credentials to continue.
            </p>
          </div>

          {promptMessage && !errorMsg && (
            <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
              {promptMessage}
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="mb-1.5 block text-sm font-medium text-slate-700">
                Username
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pr-4 pl-10 text-sm text-slate-900 focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
                />
              </div>
              {fieldErrors.username?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pr-10 pl-10 text-sm text-slate-900 focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0455e2] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#033ea8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#0455e2] hover:underline">
              Create an account
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-slate-500">
            <Link to="/" className="font-medium text-slate-600 hover:text-[#0455e2] hover:underline">
              Back to Public Home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
