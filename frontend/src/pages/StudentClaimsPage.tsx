import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Search, Undo2 } from 'lucide-react';
import { ClaimStatusBadge } from '../components/ClaimStatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StudentForbiddenNotice } from '../components/StudentForbiddenNotice';
import { useToast } from '../context/ToastContext';
import { useStudentErrorHandler } from '../hooks/useStudentErrorHandler';
import {
  extractApiError,
  fetchStudentClaims,
  getApiStatusCode,
  withdrawStudentClaim,
} from '../services/api';
import type { ClaimStatus, StudentClaim } from '../types';
import { formatDateTime } from '../utils/auth';

const STATUS_TABS: Array<{ key: 'all' | ClaimStatus; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'declined', label: 'Declined' },
  { key: 'withdrawn', label: 'Withdrawn' },
];

export function StudentClaimsPage() {
  const { showToast } = useToast();
  const { forbiddenMessage, handleStudentError } = useStudentErrorHandler();

  const [claims, setClaims] = useState<StudentClaim[]>([]);
  const [filter, setFilter] = useState<'all' | ClaimStatus>('all');
  const [loading, setLoading] = useState(true);

  const [withdrawTarget, setWithdrawTarget] = useState<StudentClaim | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchStudentClaims();
      setClaims(list);
    } catch (err) {
      handleStudentError(err);
    } finally {
      setLoading(false);
    }
  }, [handleStudentError]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      const res = await withdrawStudentClaim(withdrawTarget.id);
      setClaims((prev) => prev.map((c) => (c.id === res.claim.id ? res.claim : c)));
      showToast(res.message || 'Claim withdrawn.', 'success');
      setWithdrawTarget(null);
    } catch (err) {
      const status = getApiStatusCode(err);
      if (status === 401 || status === 403) {
        setWithdrawTarget(null);
        handleStudentError(err);
        return;
      }
      showToast(extractApiError(err).message, 'error');
      if (status === 409) {
        setWithdrawTarget(null);
        void loadClaims();
      }
    } finally {
      setWithdrawing(false);
    }
  };

  if (forbiddenMessage) {
    return <StudentForbiddenNotice message={forbiddenMessage} />;
  }

  const visibleClaims =
    filter === 'all' ? claims : claims.filter((claim) => claim.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
            <ClipboardList className="h-6 w-6" />
            My Claims
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track the status of your claim requests. Approval represents completed in-office
            handoff at OSAS.
          </p>
        </div>
        <Link
          to="/student/items"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#e99620] px-4 py-2 text-sm font-semibold text-[#172033] shadow-xs transition hover:bg-[#fcfc03]"
        >
          <Search className="h-4 w-4" />
          Browse Items
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const count =
            tab.key === 'all'
              ? claims.length
              : claims.filter((c) => c.status === tab.key).length;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === tab.key
                  ? 'bg-[#0455e2] text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your claims..." />
      ) : visibleClaims.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">
            {claims.length === 0 ? 'No claims submitted yet' : 'No claims in this status'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {claims.length === 0
              ? 'Browse unclaimed items to submit your first claim.'
              : 'Select another status tab to view your other claims.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-blue-50/70 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Reviewed / Claimed</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleClaims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{claim.item_name}</p>
                      <p className="text-xs text-slate-500">Claim #{claim.id}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <ClaimStatusBadge status={claim.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDateTime(claim.submitted_at)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {claim.date_claimed
                        ? `Claimed ${claim.date_claimed}`
                        : claim.reviewed_at
                          ? `Reviewed ${formatDateTime(claim.reviewed_at)}`
                          : 'Pending review'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {claim.can_withdraw ? (
                        <button
                          type="button"
                          onClick={() => setWithdrawTarget(claim)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                        >
                          <Undo2 className="h-3.5 w-3.5" />
                          Withdraw
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(withdrawTarget)}
        title="Withdraw Claim Request?"
        description={
          withdrawTarget
            ? `Withdrawing your claim for "${withdrawTarget.item_name}" cancels this request and permanently deletes your stored e-signature.`
            : ''
        }
        confirmLabel="Withdraw Claim"
        loading={withdrawing}
        onConfirm={handleConfirmWithdraw}
        onCancel={() => {
          if (!withdrawing) setWithdrawTarget(null);
        }}
      />
    </div>
  );
}
