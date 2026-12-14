import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Bell, CheckCircle2, PackagePlus } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractApiError, fetchNotifications } from '../services/api';
import type { NotificationItem } from '../types';

export function NotificationsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'overdue' | 'intake' | 'claimed'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchNotifications()
      .then((res) => {
        if (active) setItems(res.notifications);
      })
      .catch((err) => {
        if (active) showToast(extractApiError(err).message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const visible = items.filter((n) => (filter === 'all' ? true : n.type === filter));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
          <Bell className="h-6 w-6" />
          Notifications &amp; Alerts
        </h1>
        <p className="text-sm text-slate-600">
          Live operational alerts generated from lost item intake and claim verification records.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${items.length})` },
          {
            key: 'overdue',
            label: `Pending >7 Days (${items.filter((n) => n.type === 'overdue').length})`,
          },
          {
            key: 'intake',
            label: `Recent Intakes (${items.filter((n) => n.type === 'intake').length})`,
          },
          {
            key: 'claimed',
            label: `Verified Claims (${items.filter((n) => n.type === 'claimed').length})`,
          },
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
          No notifications in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((notif) => {
            const Icon =
              notif.type === 'overdue'
                ? AlertTriangle
                : notif.type === 'claimed'
                  ? CheckCircle2
                  : PackagePlus;
            const iconStyle =
              notif.type === 'overdue'
                ? 'bg-amber-100 text-amber-700'
                : notif.type === 'claimed'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-blue-100 text-[#0455e2]';

            return (
              <div
                key={notif.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <div className={`rounded-xl p-2.5 ${iconStyle}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-slate-900">{notif.title}</h2>
                      <StatusBadge status={notif.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{notif.description}</p>
                    {notif.date && (
                      <p className="mt-1 text-[11px] font-medium text-slate-400">{notif.date}</p>
                    )}
                  </div>
                </div>

                <Link
                  to={`/staff/items/${notif.item_id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-blue-200 px-3.5 py-2 text-xs font-semibold text-[#0455e2] hover:bg-blue-50 sm:self-center"
                >
                  Open Item
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
