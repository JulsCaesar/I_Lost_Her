import React from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDefaultHomeRoute, isEligibleStudent, isStaffUser } from '../utils/auth';
import { LoadingSpinner } from './LoadingSpinner';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireStaff?: boolean;
  requireStudent?: boolean;
}

export function ProtectedRoute({
  children,
  requireStaff = false,
  requireStudent = false,
}: ProtectedRouteProps) {
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fc]">
        <LoadingSpinner label="Checking your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireStaff && !isStaffUser(user)) {
    const fallbackRoute = getDefaultHomeRoute(user);
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fc] p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">OSAS staff access required</h1>
          <p className="mt-2 text-sm text-slate-600">
            This area is reserved for authorized OSAS staff.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={fallbackRoute}
              className="rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
            >
              {fallbackRoute === '/student/dashboard' ? 'Go to Student Dashboard' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (requireStudent && !isEligibleStudent(user)) {
    const handleSignOut = async () => {
      try {
        await logout();
        navigate('/login', { replace: true });
      } catch {
        showToast('Unable to sign out right now.', 'error');
      }
    };

    const statusReason = !user.student_id
      ? 'Your account does not have an active student profile.'
      : user.verification_status === 'pending'
        ? 'Your student registration is still awaiting OSAS verification.'
        : user.verification_status === 'rejected'
          ? 'Your student verification request was not approved. Please contact OSAS.'
          : 'Your student account is currently suspended or inactive. Please contact OSAS.';

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fc] p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Student access unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{statusReason}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {isStaffUser(user) ? (
              <Link
                to="/staff"
                className="rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
              >
                Go to Staff Portal
              </Link>
            ) : (
              <Link
                to="/"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Home
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
