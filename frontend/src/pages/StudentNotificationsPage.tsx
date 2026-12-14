import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Check, MailOpen } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StudentForbiddenNotice } from '../components/StudentForbiddenNotice';
import { useStudentLayout } from '../components/StudentLayout';
import { useToast } from '../context/ToastContext';
import { useStudentErrorHandler } from '../hooks/useStudentErrorHandler';
import { fetchStudentNotifications, updateStudentNotificationRead } from '../services/api';
import type { StudentNotification } from '../types';
import { formatDateTime } from '../utils/auth';

export function StudentNotificationsPage() {
  const { showToast } = useToast();
  const { refreshUnreadCount } = useStudentLayout();
  const { forbiddenMessage, handleStudentError } = useStudentErrorHandler();

  const [notifications, setNotifications] = useState<StudentNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchStudentNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unread_count);
    } catch (err) {
      handleStudentError(err);
    } finally {
      setLoading(false);
    }
  }, [handleStudentError]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleToggleRead = async (notif: StudentNotification) => {
    const nextRead = !notif.is_read;
    setUpdatingId(notif.id);
    try {
      const updated = await updateStudentNotificationRead(notif.id, nextRead);
      setNotifications((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setUnreadCount((prev) => Math.max(0, prev + (nextRead ? -1 : 1)));
      await refreshUnreadCount();
      showToast(nextRead ? 'Marked as read.' : 'Marked as unread.', 'info');
    } catch (err) {
      handleStudentError(err);
    } finally {
      setUpdatingId(null);
    }
  };

  if (forbiddenMessage) {
    return <StudentForbiddenNotice message={forbiddenMessage} />;
  }

  const visible = notifications.filter((n) => {
    if (filter === 'unread') return !n.is_read;
    if (filter === 'read') return n.is_read;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
          <Bell className="h-6 w-6" />
          Notifications
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Updates on your OSAS claim reviews. You have{' '}
          <span className="font-semibold text-slate-900">{unreadCount}</span> unread notification
          {unreadCount === 1 ? '' : 's'}.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${notifications.length})` },
          { key: 'unread', label: `Unread (${unreadCount})` },
          { key: 'read', label: `Read (${Math.max(0, notifications.length - unreadCount)})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key as typeof filter)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === tab.key
                ? 'bg-[#0455e2] text-white'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No notifications in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((notif) => (
            <div
              key={notif.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-xs transition sm:flex-row sm:items-center ${
                notif.is_read
                  ? 'border-slate-200 bg-white'
                  : 'border-[#0455e2]/30 bg-blue-50/40'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`rounded-xl p-2.5 ${
                    notif.is_read
                      ? 'bg-slate-100 text-slate-500'
                      : 'bg-blue-100 text-[#0455e2]'
                  }`}
                >
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900">{notif.title}</h2>
                    {!notif.is_read && (
                      <span className="rounded-full bg-[#e99620] px-2 py-0.5 text-[10px] font-bold text-[#172033] uppercase">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
                  <p className="mt-1 text-[11px] font-medium text-slate-400">
                    {formatDateTime(notif.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                {notif.claim_id && (
                  <Link
                    to="/student/claims"
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0455e2] hover:bg-blue-50"
                  >
                    My Claims
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  disabled={updatingId === notif.id}
                  onClick={() => handleToggleRead(notif)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {notif.is_read ? (
                    <>
                      <MailOpen className="h-3.5 w-3.5" />
                      Mark Unread
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0455e2]" />
                      Mark Read
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
