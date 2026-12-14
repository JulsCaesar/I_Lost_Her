import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Package,
  RotateCcw,
  Search,
} from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StudentForbiddenNotice } from '../components/StudentForbiddenNotice';
import { useStudentErrorHandler } from '../hooks/useStudentErrorHandler';
import { fetchStudentItems } from '../services/api';
import type { StudentItem } from '../types';

const PAGE_LIMIT = 12;

export function StudentItemsPage() {
  const { forbiddenMessage, handleStudentError } = useStudentErrorHandler();

  const [items, setItems] = useState<StudentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState({ q: '', location: '' });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery({
        q: searchInput.trim(),
        location: locationInput.trim(),
      });
      setOffset(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, locationInput]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchStudentItems({
        q: debouncedQuery.q,
        location: debouncedQuery.location,
        limit: PAGE_LIMIT,
        offset,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      handleStudentError(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery.q, debouncedQuery.location, offset, handleStudentError]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const resetFilters = () => {
    setSearchInput('');
    setLocationInput('');
    setDebouncedQuery({ q: '', location: '' });
    setOffset(0);
  };

  if (forbiddenMessage) {
    return <StudentForbiddenNotice message={forbiddenMessage} />;
  }

  const startItem = total === 0 ? 0 : offset + 1;
  const endItem = Math.min(offset + items.length, total);
  const hasPrev = offset > 0;
  const hasNext = offset + PAGE_LIMIT < total;
  const hasActiveFilters = Boolean(debouncedQuery.q || debouncedQuery.location);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
          <Search className="h-6 w-6" />
          Browse Unclaimed Items
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Search unclaimed items held by OSAS. Open an item to review its details and submit an
          e-signed claim.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search item name, description, or keyword..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
            />
          </div>

          <div className="relative sm:col-span-4">
            <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Filter by location found..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-10 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner label="Searching unclaimed items..." />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">
            No matching unclaimed items
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveFilters
              ? 'Try clearing or adjusting your search keywords and location filter.'
              : 'There are currently no unclaimed items available.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Showing {startItem}–{endItem} of {total} unclaimed item{total === 1 ? '' : 's'}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-5 shadow-xs transition hover:border-[#0455e2]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">{item.item_name}</h2>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      Unclaimed
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {item.item_description}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                  <div className="space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0455e2]" />
                      <span className="truncate">{item.location_found}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-[#e99620]" />
                      <span>Received {item.date_received}</span>
                    </p>
                  </div>

                  <Link
                    to={`/student/items/${item.id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0455e2] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#033ea8]"
                  >
                    View Details &amp; Claim
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {total > PAGE_LIMIT && (
            <div className="flex items-center justify-between rounded-2xl border border-blue-100 bg-white px-4 py-3 shadow-xs">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_LIMIT))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-xs font-medium text-slate-600">
                Page {Math.floor(offset / PAGE_LIMIT) + 1} of {Math.ceil(total / PAGE_LIMIT)}
              </span>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => setOffset((prev) => prev + PAGE_LIMIT)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
