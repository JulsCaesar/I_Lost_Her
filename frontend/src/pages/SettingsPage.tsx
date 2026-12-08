import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Server, Settings as SettingsIcon } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { API_BASE_URL, fetchCurrentUser } from '../services/api';

export function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { showToast } = useToast();
  const [apiStatus, setApiStatus] = useState<'checking' | 'connected' | 'error'>('checking');

  useEffect(() => {
    fetchCurrentUser()
      .then(() => setApiStatus('connected'))
      .catch(() => setApiStatus('error'));
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-[#0455e2]">
          <SettingsIcon className="h-6 w-6" />
          Portal Settings
        </h1>
        <p className="text-sm text-slate-600">
          Customize your dashboard workspace preferences and inspect backend API connectivity.
        </p>
      </div>

      <section className="space-y-5 rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Dashboard Display Preferences</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase">
              Default Layout
            </label>
            <select
              value={settings.defaultView}
              onChange={(e) => {
                updateSettings({ defaultView: e.target.value as 'grid' | 'table' });
                showToast('Default view preference saved.', 'success');
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="grid">Card Grid</option>
              <option value="table">Data Table</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase">
              Default Sort Order
            </label>
            <select
              value={settings.defaultSort}
              onChange={(e) => {
                updateSettings({ defaultSort: e.target.value });
                showToast('Default sort order saved.', 'success');
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="date_desc">Date: Newest first</option>
              <option value="date_asc">Date: Oldest first</option>
              <option value="location_asc">Location: A–Z</option>
              <option value="department_asc">Department: A–Z</option>
              <option value="name_asc">Item Name: A–Z</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase">
              Items Per Page
            </label>
            <select
              value={settings.itemsPerPage}
              onChange={(e) => {
                updateSettings({ itemsPerPage: Number(e.target.value) });
                showToast('Pagination setting saved.', 'success');
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value={6}>6 items</option>
              <option value={9}>9 items</option>
              <option value={12}>12 items</option>
              <option value={24}>24 items</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={settings.compactCards}
                onChange={(e) => {
                  updateSettings({ compactCards: e.target.checked });
                  showToast('Card density updated.', 'success');
                }}
                className="h-4 w-4 rounded border-slate-300 text-[#0455e2]"
              />
              Use compact photo cards
            </label>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => {
              resetSettings();
              showToast('Settings restored to defaults.', 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Defaults
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <Server className="h-4 w-4 text-[#0455e2]" />
          Backend Connection
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Configured API Endpoint</p>
            <p className="mt-0.5 font-mono text-xs text-slate-800">
              {API_BASE_URL || 'Same-origin Vite proxy (/api)'}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              apiStatus === 'connected'
                ? 'bg-emerald-100 text-emerald-800'
                : apiStatus === 'checking'
                  ? 'bg-slate-200 text-slate-700'
                  : 'bg-red-100 text-red-700'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {apiStatus === 'connected'
              ? 'Connected to Django API'
              : apiStatus === 'checking'
                ? 'Checking...'
                : 'Connection Error'}
          </span>
        </div>
      </section>
    </div>
  );
}
