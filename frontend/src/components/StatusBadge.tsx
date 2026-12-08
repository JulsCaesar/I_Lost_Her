import type { ItemStatus } from '../types';

export function StatusBadge({ status }: { status: ItemStatus }) {
  const isClaimed = status === 'Claimed';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        isClaimed
          ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200'
          : 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
      }`}
    >
      <span
        className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
          isClaimed ? 'bg-emerald-600' : 'bg-amber-500'
        }`}
      />
      {status}
    </span>
  );
}
