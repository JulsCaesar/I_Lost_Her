import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardSignature,
  LogIn,
  LogOut,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, fetchStudentLandingItems } from '../services/api';
import type { StudentLandingItem } from '../types';
import { getDefaultHomeRoute, isEligibleStudent, isStaffUser } from '../utils/auth';

export function LandingPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState<StudentLandingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [signInPrompt, setSignInPrompt] = useState<{
    targetPath: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetchStudentLandingItems()
      .then((list) => {
        if (active) setItems(list);
      })
      .catch((err) => {
        if (active) setErrorMsg(extractApiError(err).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleProtectedAction = (targetPath: string, label: string) => {
    if (isEligibleStudent(user)) {
      navigate(targetPath);
      return;
    }

    if (isStaffUser(user)) {
      if (targetPath === '/student/items') {
        navigate('/staff');
      } else {
        const itemId = targetPath.split('/').pop();
        navigate(itemId ? `/staff/items/${itemId}` : '/staff');
      }
      return;
    }

    if (user) {
      navigate(targetPath);
      return;
    }

    setSignInPrompt({ targetPath, label });
  };

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Signed out successfully.', 'info');
    } catch {
      showToast('Unable to sign out right now.', 'error');
    }
  };

  const homeRoute = getDefaultHomeRoute(user);

  return (
    <div className="min-h-screen bg-[#f3f6fc] text-[#172033]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-blue-100 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/osas-logo.jpg"
              alt="OSAS Logo"
              className="h-10 w-10 rounded-full border border-blue-100 object-cover"
            />
            <div>
              <p className="text-sm font-bold text-[#0455e2]">OSAS Lost &amp; Found</p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Office of Student Affairs &amp; Services
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                {homeRoute !== '/' && (
                  <Link
                    to={homeRoute}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0455e2] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#033ea8] sm:text-sm"
                  >
                    {isStaffUser(user) ? 'Staff Dashboard' : 'Student Dashboard'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <LogIn className="h-4 w-4 text-[#0455e2]" />
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0455e2] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#033ea8] sm:text-sm"
                >
                  <UserPlus className="h-4 w-4" />
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#0455e2] via-[#0746b8] to-[#022a75] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#fcfc03] uppercase">
              <ShieldCheck className="h-4 w-4" />
              Verified Campus Lost &amp; Found Portal
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Lost something on campus? Recover it securely through OSAS.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
              Browse recently turned-in unclaimed items, submit a verified claim with your
              e-signature, and track OSAS review updates from submission to in-office handoff.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  handleProtectedAction('/student/items', 'browse all unclaimed items')
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#e99620] px-5 py-3 text-sm font-bold text-[#172033] shadow-md transition hover:bg-[#fcfc03]"
              >
                <Search className="h-4 w-4" />
                Browse Unclaimed Items
              </button>
              {!user && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <UserPlus className="h-4 w-4" />
                  Create Student Account
                </Link>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fcfc03]">
                <Search className="h-4 w-4" />
                1. Browse &amp; Identify
              </div>
              <p className="mt-1 text-xs leading-relaxed text-blue-50">
                Sign in with your OSAS-verified student account to search unclaimed items.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fcfc03]">
                <ClipboardSignature className="h-4 w-4" />
                2. Submit E-Signed Claim
              </div>
              <p className="mt-1 text-xs leading-relaxed text-blue-50">
                Provide your consent and e-signature directly on the item page.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#fcfc03]">
                <CheckCircle2 className="h-4 w-4" />
                3. In-Office Handoff
              </div>
              <p className="mt-1 text-xs leading-relaxed text-blue-50">
                Receive instant notifications as OSAS reviews and approves your claim.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Public Item Preview */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-[#0455e2] sm:text-2xl">
              Recently Received Unclaimed Items
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Preview the latest items logged at the OSAS office. Sign in to view full item
              descriptions or submit a claim.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleProtectedAction('/student/items', 'browse all unclaimed items')}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-[#0455e2] shadow-xs transition hover:bg-blue-50"
          >
            Browse All Items
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading recent items..." />
        ) : errorMsg ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {errorMsg}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              No unclaimed items listed right now
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Check back later or sign in to check your existing claims.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  handleProtectedAction(`/student/items/${item.id}`, item.item_name)
                }
                className="group flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#0455e2]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex rounded-xl bg-blue-50 p-2.5 text-[#0455e2] transition group-hover:bg-[#0455e2] group-hover:text-white">
                      <Package className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      Unclaimed
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-[#0455e2]">
                    {item.item_name}
                  </h3>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0455e2]" />
                    <span className="truncate">{item.location_found}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#e99620]" />
                    <span>Received {item.date_received}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {/* Sign-In Prompt Modal */}
      {signInPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-blue-100 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#0455e2]">
                  <LogIn className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Sign In Required</h3>
              </div>
              <button
                type="button"
                onClick={() => setSignInPrompt(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close prompt"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Please sign in with your active, OSAS-verified student account to view{' '}
              <span className="font-semibold text-slate-900">{signInPrompt.label}</span>. You will
              be returned there automatically once signed in.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSignInPrompt(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <Link
                to="/register"
                className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-[#0455e2] hover:bg-blue-100"
              >
                Register
              </Link>
              <button
                type="button"
                onClick={() =>
                  navigate('/login', {
                    state: {
                      from: { pathname: signInPrompt.targetPath },
                      promptMessage: `Sign in to continue to ${signInPrompt.label}.`,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
