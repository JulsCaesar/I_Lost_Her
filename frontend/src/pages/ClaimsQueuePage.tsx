import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock, Search } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractApiError, fetchItems } from '../services/api';
import type { Item, ItemStatus } from '../types';

export function ClaimsQueuePage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<ItemStatus>('Unclaimed');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [counts, setCounts] = useState({ total: 0, unclaimed: 0, claimed: 0 });
  const [loading, setLoading] = useState(true);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchItems({
        status: tab,
        q: search.trim(),
        sort: 'date_desc',
      });
      setItems(res.items);
      setCounts(res.counts);
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, search, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(loadClaims, 200);
    return () => window.clearTimeout(timer);
  }, [loadClaims]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
            <ClipboardCheck className="h-6 w-6" />
            Claim Verification Workspace
          </h1>
          <p className="text-sm text-slate-600">
            Select an item to verify claimant ownership or review completed releases.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item, claimant, ID..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-[#0455e2] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex gap-2">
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

      {loading ? (
        <LoadingSpinner label="Loading claims queue..." />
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
                        to={`/items/${item.id}`}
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
    </div>
  );
}
