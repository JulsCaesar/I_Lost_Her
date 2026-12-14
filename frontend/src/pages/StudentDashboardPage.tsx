import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Package,
  Search,
  XCircle,
} from 'lucide-react';
import { ClaimStatusBadge } from '../components/ClaimStatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StudentForbiddenNotice } from '../components/StudentForbiddenNotice';
import { useAuth } from '../context/AuthContext';
import { useStudentErrorHandler } from '../hooks/useStudentErrorHandler';
import { fetchStudentDashboard } from '../services/api';
import type { StudentDashboardResponse } from '../types';
import { formatDateTime } from '../utils/auth';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const { forbiddenMessage, handleStudentError } = useStudentErrorHandler();
  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchStudentDashboard();
      setData(res);
    } catch (err) {
      handleStudentError(err);
    } finally {
      setLoading(false);
    }
  }, [handleStudentError]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (forbiddenMessage) {
    return <StudentForbiddenNotice message={forbiddenMessage} />;
  }

  if (loading) {
    return <LoadingSpinner label="Loading your dashboard..." />;
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">Unable to load dashboard data right now.</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, recent_claims, recent_notifications, recent_items } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0455e2]">
            Welcome, {user?.first_name || user?.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Student ID {user?.student_id} · {user?.department} {user?.year_section}
          </p>
        </div>
        <Link
          to="/student/items"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e99620] px-4 py-2.5 text-sm font-semibold text-[#172033] shadow-xs transition hover:bg-[#fcfc03]"
        >
          <Search className="h-4 w-4" />
          Browse Unclaimed Items
        </Link>
      </div>

      {/* Personal Claim KPIs */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Active Claims
            </span>
            <span className="rounded-xl bg-blue-50 p-2 text-[#0455e2]">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.active_claims}
          </p>
          <p className="mt-1 text-xs text-slate-500">Submitted or under OSAS review</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Approved Claims
            </span>
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.approved_claims}
          </p>
          <p className="mt-1 text-xs text-slate-500">Completed in-office handoffs</p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Declined Claims
            </span>
            <span className="rounded-xl bg-red-50 p-2 text-red-600">
              <XCircle className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.declined_claims}
          </p>
          <p className="mt-1 text-xs text-slate-500">Claims declined after review</p>
        </div>
      </section>

      {/* Recent Claims & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardList className="h-4 w-4 text-[#0455e2]" />
              Recent Claims
            </h2>
            <Link
              to="/student/claims"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0455e2] hover:underline"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recent_claims.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              You have not submitted any claims yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_claims.map((claim) => (
                <div
                  key={claim.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {claim.item_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Submitted {formatDateTime(claim.submitted_at)}
                    </p>
                  </div>
                  <ClaimStatusBadge status={claim.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Bell className="h-4 w-4 text-[#e99620]" />
              Recent Notifications
            </h2>
            <Link
              to="/student/notifications"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0455e2] hover:underline"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recent_notifications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No notifications yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent_notifications.map((notif) => (
                <div key={notif.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      {!notif.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#0455e2]" />
                      )}
                      {notif.title}
                    </p>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatDateTime(notif.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Unclaimed Items */}
      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Package className="h-4 w-4 text-[#0455e2]" />
            Recent Unclaimed Items
          </h2>
          <Link
            to="/student/items"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0455e2] hover:underline"
          >
            Browse All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recent_items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            No unclaimed items are currently listed.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent_items.map((item) => (
              <Link
                key={item.id}
                to={`/student/items/${item.id}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-[#0455e2]/40 hover:bg-white hover:shadow-xs"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0455e2]">
                    {item.item_name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {item.item_description}
                  </p>
                </div>
                <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-2.5 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#0455e2]" />
                    <span className="truncate">{item.location_found}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#e99620]" />
                    <span>Received {item.date_received}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
