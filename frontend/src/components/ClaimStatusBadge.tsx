import type { ClaimStatus } from '../types';

const STATUS_CONFIG: Record<
  ClaimStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  submitted: {
    label: 'Submitted',
    badgeClass: 'bg-blue-100 text-blue-800 ring-1 ring-blue-200',
    dotClass: 'bg-blue-600',
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
    dotClass: 'bg-amber-500',
  },
  approved: {
    label: 'Approved',
    badgeClass: 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  declined: {
    label: 'Declined',
    badgeClass: 'bg-red-100 text-red-800 ring-1 ring-red-200',
    dotClass: 'bg-red-600',
  },
  withdrawn: {
    label: 'Withdrawn',
    badgeClass: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
    dotClass: 'bg-slate-500',
  },
};

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    badgeClass: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
    dotClass: 'bg-slate-500',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${cfg.badgeClass}`}
    >
      <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  );
}
