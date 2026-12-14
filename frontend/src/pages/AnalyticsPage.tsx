import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Package,
  TrendingUp,
} from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractApiError, fetchAnalytics, fetchItems } from '../services/api';
import type { AnalyticsResponse } from '../types';

export function AnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAnalytics()
      .then((res) => {
        if (active) setData(res);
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

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await fetchItems({ sort: 'date_desc' });
      const headers = [
        'ID',
        'Item Name',
        'Description',
        'Status',
        'Finder Name',
        'Department',
        'Year/Section',
        'Location Found',
        'Date Received',
        'Claimant Name',
        'Claimant ID',
        'Date Claimed',
        'Ownership Verified',
      ];
      const escape = (val: string | number | boolean | null | undefined) => {
        const str = String(val ?? '');
        return `"${str.replace(/"/g, '""')}"`;
      };
      const rows = res.items.map((item) =>
        [
          item.id,
          item.item_name,
          item.item_description,
          item.status,
          item.finder_name,
          item.department,
          item.year_section,
          item.location_found,
          item.date_received,
          item.claimant_name,
          item.claimant_id_number,
          item.date_claimed,
          item.ownership_verified,
        ]
          .map(escape)
          .join(','),
      );
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `osas-lost-and-found-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Inventory report exported as CSV.', 'success');
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Calculating live analytics..." />;
  }

  if (!data) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600">
        Unable to load analytics data.
      </div>
    );
  }

  const { summary, by_department, by_location, monthly_trend, recent_activity } = data;
  const maxDept = Math.max(1, ...by_department.map((d) => d.total));
  const maxLoc = Math.max(1, ...by_location.map((l) => l.total));
  const maxTrend = Math.max(1, ...monthly_trend.flatMap((m) => [m.received, m.claimed]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
            <BarChart3 className="h-6 w-6" />
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-600">
            Live metrics aggregated directly from your SQLite Lost &amp; Found records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#033ea8] disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting...' : 'Export CSV Report'}
        </button>
      </div>

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Total Items</span>
            <Package className="h-4 w-4 text-[#0455e2]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.total_items}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.unclaimed_items} unclaimed · {summary.claimed_items} claimed
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Claim Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.claim_rate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.verified_claims} verified ownership claims
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Avg. Turnaround</span>
            <Clock className="h-4 w-4 text-[#e99620]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.avg_days_to_claim !== null ? `${summary.avg_days_to_claim}d` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Average days from intake to claim</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Photo &amp; Consent</span>
            <Camera className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.items_with_photos}/{summary.total_items}
          </p>
          <p className="mt-1 text-xs text-slate-500">{summary.consent_rate}% photo consent logged</p>
        </div>
      </section>

      {/* Breakdowns */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">Items by Department</h2>
          {by_department.length === 0 ? (
            <p className="text-sm text-slate-500">No department data available.</p>
          ) : (
            <div className="space-y-3">
              {by_department.map((row) => (
                <div key={row.department}>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="font-semibold text-slate-800">{row.department}</span>
                    <span className="text-slate-500 tabular-nums">
                      {row.total} total ({row.unclaimed} unclaimed, {row.claimed} claimed)
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="bg-emerald-500"
                      style={{ width: `${(row.claimed / maxDept) * 100}%` }}
                      title={`Claimed: ${row.claimed}`}
                    />
                    <div
                      className="bg-[#e99620]"
                      style={{ width: `${(row.unclaimed / maxDept) * 100}%` }}
                      title={`Unclaimed: ${row.unclaimed}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">Items by Location Found</h2>
          {by_location.length === 0 ? (
            <p className="text-sm text-slate-500">No location data available.</p>
          ) : (
            <div className="space-y-3">
              {by_location.map((row) => (
                <div key={row.location}>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium">
                    <span className="font-semibold text-slate-800">{row.location}</span>
                    <span className="text-slate-500 tabular-nums">{row.total} items</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0455e2]"
                      style={{ width: `${(row.total / maxLoc) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Monthly Trend */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <TrendingUp className="h-4 w-4 text-[#0455e2]" />
          Monthly Intake vs. Claimed Trend
        </h2>
        {monthly_trend.length === 0 ? (
          <p className="text-sm text-slate-500">No dated records yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {monthly_trend.map((m) => (
              <div key={m.month} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="text-xs font-bold text-slate-700">{m.month}</p>
                <div className="mt-3 flex h-20 items-end gap-2">
                  <div className="flex flex-1 flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t bg-[#0455e2]"
                      style={{ height: `${Math.max(8, (m.received / maxTrend) * 64)}px` }}
                    />
                    <span className="text-[10px] font-semibold text-slate-600">{m.received}</span>
                  </div>
                  <div className="flex flex-1 flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t bg-emerald-500"
                      style={{ height: `${Math.max(8, (m.claimed / maxTrend) * 64)}px` }}
                    />
                    <span className="text-[10px] font-semibold text-slate-600">{m.claimed}</span>
                  </div>
                </div>
                <p className="mt-2 text-center text-[10px] text-slate-500">Received / Claimed</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent Item Activity</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Item</th>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Location</th>
                <th className="px-6 py-3">Received</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent_activity.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-semibold text-[#0455e2]">
                    <Link to={`/staff/items/${item.id}`} className="hover:underline">
                      {item.item_name}
                    </Link>
                  </td>
                  <td className="px-6 py-3 text-slate-700">{item.department}</td>
                  <td className="px-6 py-3 text-slate-700">{item.location_found}</td>
                  <td className="px-6 py-3 text-slate-600 tabular-nums">{item.date_received}</td>
                  <td className="px-6 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
