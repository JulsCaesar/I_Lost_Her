import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ClipboardSignature,
  Clock,
  Eye,
  Printer,
  Search,
  XCircle,
} from 'lucide-react';
import { ClaimStatusBadge } from '../components/ClaimStatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import {
  extractApiError,
  fetchItems,
  fetchStaffClaims,
  getClaimSlipUrl,
  reviewStaffClaim,
} from '../services/api';
import type { ClaimStatus, Item, StaffClaim } from '../types';
import { formatDateTime } from '../utils/auth';

type QueueTab = 'student_claims' | 'Unclaimed' | 'Claimed';

export function ClaimsQueuePage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<QueueTab>('student_claims');
  const [claimStatusFilter, setClaimStatusFilter] = useState<'all' | ClaimStatus>('all');
  const [search, setSearch] = useState('');

  const [items, setItems] = useState<Item[]>([]);
  const [counts, setCounts] = useState({ total: 0, unclaimed: 0, claimed: 0 });
  const [studentClaims, setStudentClaims] = useState<StaffClaim[]>([]);
  const [loading, setLoading] = useState(true);

  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    claim: StaffClaim;
    decision: 'approved' | 'declined';
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [itemsRes, claimsList] = await Promise.all([
        fetchItems({
          status: tab === 'student_claims' ? undefined : tab,
          q: tab === 'student_claims' ? '' : search.trim(),
          sort: 'date_desc',
        }),
        fetchStaffClaims(),
      ]);
      setItems(itemsRes.items);
      setCounts(itemsRes.counts);
      setStudentClaims(claimsList);
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, search, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, 200);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleReviewClaim = async (
    claimId: number,
    decision: 'under_review' | 'approved' | 'declined',
  ) => {
    setReviewingId(claimId);
    try {
      const res = await reviewStaffClaim(claimId, decision);
      showToast(res.message || 'Claim status updated.', 'success');
      setConfirmAction(null);
      await loadData();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    } finally {
      setReviewingId(null);
    }
  };

  const activeStudentClaimCount = studentClaims.filter(
    (c) => c.status === 'submitted' || c.status === 'under_review',
  ).length;

  const normalizedSearch = search.trim().toLowerCase();
  const filteredStudentClaims = studentClaims.filter((claim) => {
    if (claimStatusFilter !== 'all' && claim.status !== claimStatusFilter) {
      return false;
    }
    if (!normalizedSearch) return true;
    const haystack = [
      claim.item_name,
      claim.student?.full_name || '',
      claim.student?.student_id || '',
      claim.student?.department || '',
      claim.student?.username || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
            <ClipboardCheck className="h-6 w-6" />
            Claim Verification Workspace
          </h1>
          <p className="text-sm text-slate-600">
            Review student claim requests, verify in-office handoffs, and print approved claim
            slips.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item, student, ID..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0455e2] focus:outline-none"
          />
        </div>
      </div>

      {/* Primary Workspace Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('student_claims')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'student_claims'
              ? 'bg-[#0455e2] text-white shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          }`}
        >
          <ClipboardSignature className="h-4 w-4" />
          Student Claim Requests ({activeStudentClaimCount} pending)
        </button>
        <button
          type="button"
          onClick={() => setTab('Unclaimed')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'Unclaimed'
              ? 'bg-[#e99620] text-[#172033] shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          }`}
        >
          <Clock className="h-4 w-4" />
          Ready to Claim ({counts.unclaimed})
        </button>
        <button
          type="button"
          onClick={() => setTab('Claimed')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'Claimed'
              ? 'bg-[#0455e2] text-white shadow-xs'
              : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Claimed History ({counts.claimed})
        </button>
      </div>

      {tab === 'student_claims' && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: `All (${studentClaims.length})` },
              { key: 'submitted', label: 'Submitted' },
              { key: 'under_review', label: 'Under Review' },
              { key: 'approved', label: 'Approved' },
              { key: 'declined', label: 'Declined' },
              { key: 'withdrawn', label: 'Withdrawn' },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setClaimStatusFilter(pill.key)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                claimStatusFilter === pill.key
                  ? 'bg-[#0455e2] text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading claims queue..." />
      ) : tab === 'student_claims' ? (
        filteredStudentClaims.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-semibold text-slate-800">
              No student claim requests match your current filter.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-blue-50/70 text-xs font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudentClaims.map((claim) => {
                    const isActive =
                      claim.status === 'submitted' || claim.status === 'under_review';
                    const isBusy = reviewingId === claim.id;

                    return (
                      <tr key={claim.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/staff/items/${claim.item_id}`}
                            className="font-semibold text-[#0455e2] hover:underline"
                          >
                            {claim.item_name}
                          </Link>
                          <p className="text-xs text-slate-500">Claim #{claim.id}</p>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {claim.student ? (
                            <div>
                              <p className="font-medium text-slate-900">
                                {claim.student.full_name}
                              </p>
                              <p className="text-xs text-slate-500">
                                ID {claim.student.student_id || '—'} ·{' '}
                                {claim.student.department || ''} {claim.student.year_section || ''}
                              </p>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          <p>{formatDateTime(claim.submitted_at)}</p>
                          {claim.date_claimed && (
                            <p className="text-emerald-700">Claimed {claim.date_claimed}</p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <ClaimStatusBadge status={claim.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {claim.status === 'submitted' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReviewClaim(claim.id, 'under_review')}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Under Review
                              </button>
                            )}
                            {isActive && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    setConfirmAction({ claim, decision: 'approved' })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    setConfirmAction({ claim, decision: 'declined' })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Decline
                                </button>
                              </>
                            )}
                            {claim.status === 'approved' && (
                              <a
                                href={getClaimSlipUrl(claim.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0455e2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#033ea8]"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                Print Slip
                              </a>
                            )}
                            {!isActive && claim.status !== 'approved' && (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            No {tab.toLowerCase()} items match your search.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-blue-50/70 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Location Found</th>
                  <th className="px-4 py-3">Date Received</th>
                  <th className="px-4 py-3">
                    {tab === 'Claimed' ? 'Claimant & ID' : 'Finder'}
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.item_name}</p>
                      <p className="line-clamp-1 max-w-xs text-xs text-slate-500">
                        {item.item_description}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.location_found}</td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">{item.date_received}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {tab === 'Claimed' ? (
                        <div>
                          <p className="font-medium">{item.claimant_name || '—'}</p>
                          <p className="text-xs text-slate-500">
                            {item.claimant_id_number ? `ID ${item.claimant_id_number}` : ''}{' '}
                            {item.date_claimed ? `· ${item.date_claimed}` : ''}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium">{item.finder_name}</p>
                          <p className="text-xs text-slate-500">{item.department}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/staff/items/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0455e2] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-[#033ea8]"
                      >
                        {tab === 'Unclaimed' ? 'Process Claim' : 'Review Record'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmAction)}
        title={
          confirmAction?.decision === 'approved'
            ? 'Approve & Complete In-Office Handoff?'
            : 'Decline Student Claim?'
        }
        description={
          confirmAction?.decision === 'approved'
            ? `Approving Claim #${confirmAction.claim.id} for "${confirmAction.claim.item_name}" marks the item as Claimed, records today's claim date, notifies the student, and retains the e-signature for the printable slip.`
            : confirmAction
              ? `Declining Claim #${confirmAction.claim.id} for "${confirmAction.claim.item_name}" notifies the student and permanently deletes the submitted e-signature.`
              : ''
        }
        confirmLabel={
          confirmAction?.decision === 'approved' ? 'Approve Claim' : 'Decline Claim'
        }
        loading={Boolean(confirmAction && reviewingId === confirmAction.claim.id)}
        onConfirm={() => {
          if (confirmAction) {
            void handleReviewClaim(confirmAction.claim.id, confirmAction.decision);
          }
        }}
        onCancel={() => {
          if (!reviewingId) setConfirmAction(null);
        }}
      />
    </div>
  );
}
