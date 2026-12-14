import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, CheckSquare, ImagePlus, Save, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { createItem, extractApiError } from '../services/api';
import type { FieldErrors } from '../types';

export function AddItemPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    finder_name: '',
    department: '',
    year_section: '',
    location_found: '',
    date_received: today,
    item_name: '',
    item_description: '',
    consent_given: false,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const clearPhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(null);
    setPreviewUrl(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});

    const payload = new FormData();
    payload.append('finder_name', form.finder_name.trim());
    payload.append('department', form.department.trim());
    payload.append('year_section', form.year_section.trim());
    payload.append('location_found', form.location_found.trim());
    payload.append('date_received', form.date_received);
    payload.append('item_name', form.item_name.trim());
    payload.append('item_description', form.item_description.trim());
    payload.append('consent_given', form.consent_given ? 'true' : 'false');
    if (photoFile) {
      payload.append('finder_photo', photoFile);
    }

    setSubmitting(true);
    try {
      const result = await createItem(payload);
      showToast(result.message || 'Lost item added successfully.', 'success');
      navigate(`/staff/items/${result.item.id}`);
    } catch (err) {
      const parsed = extractApiError(err);
      setErrorMsg(parsed.message);
      setFieldErrors(parsed.errors);
      showToast(parsed.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/staff"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0455e2] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-[#0455e2]">New Item Intake Form</h1>
          <p className="text-sm text-slate-600">
            Record a found item surrendered to the OSAS office.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Left: Finder & Intake Details */}
        <section className="space-y-4 rounded-2xl border border-blue-200 border-t-4 border-t-[#e99620] bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-lg font-semibold text-[#0455e2]">Finder&apos;s Information</h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.finder_name}
              onChange={(e) => setForm((p) => ({ ...p, finder_name: e.target.value }))}
              placeholder="Finder full name"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
            />
            {fieldErrors.finder_name?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Department <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                placeholder="e.g., BSIT, BSA"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
              />
              {fieldErrors.department?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Year &amp; Section <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.year_section}
                onChange={(e) => setForm((p) => ({ ...p, year_section: e.target.value }))}
                placeholder="e.g., 3-A"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
              />
              {fieldErrors.year_section?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Location Found <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.location_found}
              onChange={(e) => setForm((p) => ({ ...p, location_found: e.target.value }))}
              placeholder="e.g., Library 2nd Floor"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
            />
            {fieldErrors.location_found?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Date Received <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={form.date_received}
              onChange={(e) => setForm((p) => ({ ...p, date_received: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
            />
            {fieldErrors.date_received?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Item Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.item_name}
              onChange={(e) => setForm((p) => ({ ...p, item_name: e.target.value }))}
              placeholder="e.g., Black Hydro Flask"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
            />
            {fieldErrors.item_name?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Upload Image</label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#0455e2]/50 bg-blue-50/50 px-4 py-3 text-xs font-semibold text-[#0455e2] transition hover:bg-blue-50">
              <Camera className="h-4 w-4" />
              <span>{photoFile ? photoFile.name : 'Select found item photo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="sr-only"
              />
            </label>
            {fieldErrors.finder_photo?.map((err) => (
              <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
            ))}
          </div>
        </section>

        {/* Right: Image Preview, Description & Consent */}
        <section className="flex flex-col justify-between space-y-5 rounded-2xl border border-blue-200 border-t-4 border-t-[#0455e2] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#0455e2]">Item Image Preview</h2>
              {previewUrl && (
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove photo
                </button>
              )}
            </div>

            <div className="flex h-72 items-center justify-center overflow-hidden rounded-xl border border-blue-200 bg-blue-50/40">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview of selected lost item"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <ImagePlus className="h-10 w-10 text-[#0455e2]/40" />
                  <p className="text-xs font-medium text-slate-500">
                    Image preview will appear here
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Item Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={form.item_description}
                onChange={(e) => setForm((p) => ({ ...p, item_description: e.target.value }))}
                placeholder="Describe distinctive marks, color, brand, contents, or condition..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
              />
              {fieldErrors.item_description?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 sm:text-sm">
              <input
                type="checkbox"
                checked={form.consent_given}
                onChange={(e) => setForm((p) => ({ ...p, consent_given: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#0455e2] focus:ring-[#0455e2]"
              />
              <span className="flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 text-[#0455e2]" />
                I confirm consent for photography has been obtained.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e99620] px-6 py-2.5 text-sm font-bold text-[#172033] shadow-sm transition hover:bg-[#fcfc03] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Record'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
