import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  ImageOff,
  LayoutGrid,
  List,
  MapPin,
  Package,
  PlusCircle,
  RotateCcw,
  Search,
} from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, fetchItems } from '../services/api';
import type { Item, ItemsCounts } from '../types';

export function DashboardPage() {
  const { settings } = useSettings();
  const { showToast } = useToast();

  const [items, setItems] = useState<Item[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [counts, setCounts] = useState<ItemsCounts>({ total: 0, unclaimed: 0, claimed: 0 });
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [sort, setSort] = useState<string>(settings.defaultSort || 'date_desc');
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(settings.defaultView);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchItems({
        status,
        department,
        location,
        sort,
        q: debouncedSearch,
      });
      setItems(data.items);
      setDepartments(data.departments);
      setLocations(data.locations);
      setCounts(data.counts);
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [status, department, location, sort, debouncedSearch, showToast]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const totalPages = Math.max(1, Math.ceil(items.length / settings.itemsPerPage));
  const currentPage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * settings.itemsPerPage;
    return items.slice(start, start + settings.itemsPerPage);
  }, [items, currentPage, settings.itemsPerPage]);

  const claimRate = counts.total > 0 ? Math.round((counts.claimed / counts.total) * 100) : 0;

  const resetFilters = () => {
    setStatus('');
    setDepartment('');
    setLocation('');
    setSort(settings.defaultSort || 'date_desc');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(status || department || location || debouncedSearch);

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Total Logged Items
            </span>
            <span className="rounded-xl bg-blue-50 p-2 text-[#0455e2]">
              <Package className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{counts.total}</p>
          <p className="mt-1 text-xs text-slate-500">All records in database</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Unclaimed Items
            </span>
            <span className="rounded-xl bg-amber-50 p-2 text-[#e99620]">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{counts.unclaimed}</p>
          <p className="mt-1 text-xs text-slate-500">Awaiting owner verification</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Claimed Items
            </span>
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{counts.claimed}</p>
          <p className="mt-1 text-xs text-slate-500">Verified &amp; released to owners</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Recovery Rate
            </span>
            <span className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Archive className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">{claimRate}%</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0455e2] transition-all"
              style={{ width: `${claimRate}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              Status:
            </span>
            {[
              { value: '', label: `All (${counts.total})` },
              { value: 'Unclaimed', label: `Unclaimed (${counts.unclaimed})` },
              { value: 'Claimed', label: `Claimed (${counts.claimed})` },
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => {
                  setStatus(pill.value);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  status === pill.value
                    ? 'bg-[#0455e2] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Search + View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search items, finders, claimants..."
                className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
                aria-label="Search lost items"
              />
            </div>

            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#0455e2] shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'table'
                    ? 'bg-white text-[#0455e2] shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                aria-label="Table view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Dropdown Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Department</span>
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0455e2] focus:outline-none"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Location</span>
            <select
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0455e2] focus:outline-none"
            >
              <option value="">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span>Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#0455e2] focus:outline-none"
            >
              <option value="date_desc">Date: Newest first</option>
              <option value="date_asc">Date: Oldest first</option>
              <option value="location_asc">Location: A–Z</option>
              <option value="location_desc">Location: Z–A</option>
              <option value="department_asc">Department: A–Z</option>
              <option value="department_desc">Department: Z–A</option>
              <option value="name_asc">Item Name: A–Z</option>
              <option value="name_desc">Item Name: Z–A</option>
            </select>
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <span className="ml-auto text-xs text-slate-500">
            Showing {items.length} matching {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </section>

      {/* Items Display */}
      {loading ? (
        <LoadingSpinner label="Loading lost & found inventory..." />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No lost items found</h2>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveFilters
              ? 'Try clearing or adjusting your active filters.'
              : 'Get started by logging a newly surrendered lost item.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
            <Link
              to="/staff/items/new"
              className="inline-flex items-center gap-2 rounded-xl bg-[#e99620] px-4 py-2 text-sm font-semibold text-[#172033] hover:bg-[#fcfc03]"
            >
              <PlusCircle className="h-4 w-4" />
              Add New Item
            </Link>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedItems.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-blue-100 border-t-4 border-t-[#e99620] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Link
                to={`/staff/items/${item.id}`}
                className={`relative block overflow-hidden bg-slate-100 ${
                  settings.compactCards ? 'h-40' : 'h-48'
                }`}
              >
                {item.finder_photo ? (
                  <img
                    src={item.finder_photo}
                    alt={item.item_name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-blue-50/60 text-slate-400">
                    <ImageOff className="h-8 w-8 text-[#0455e2]/40" />
                    <span className="text-xs font-medium text-slate-500">No photo uploaded</span>
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <StatusBadge status={item.status} />
                </div>
              </Link>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/staff/items/${item.id}`}
                      className="line-clamp-1 text-base font-semibold text-slate-900 hover:text-[#0455e2]"
                    >
                      {item.item_name}
                    </Link>
                    <span className="shrink-0 rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0455e2]">
                      {item.department}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.item_description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#0455e2]" />
                      <span className="line-clamp-1">{item.location_found}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>{item.date_received}</span>
                    </p>
                  </div>

                  <Link
                    to={`/staff/items/${item.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0455e2] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#033ea8]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-blue-50/70 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Finder</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Location Found</th>
                  <th className="px-4 py-3">Date Received</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {item.finder_photo ? (
                          <img
                            src={item.finder_photo}
                            alt={item.item_name}
                            className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-[#0455e2]/50">
                            <ImageOff className="h-4 w-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{item.item_name}</p>
                          <p className="line-clamp-1 max-w-xs text-xs text-slate-500">
                            {item.item_description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.finder_name}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#0455e2]">
                        {item.department}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.location_found}</td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums">{item.date_received}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/staff/items/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0455e2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#033ea8]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-600">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
