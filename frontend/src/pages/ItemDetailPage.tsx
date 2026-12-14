import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Edit3,
  ImageOff,
  MapPin,
  Save,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import {
  deleteItem,
  extractApiError,
  fetchItemById,
  processClaim,
  updateItem,
} from '../services/api';
import type { FieldErrors, Item, ItemStatus } from '../types';

export function ItemDetailPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Process claim form state
  const [claimForm, setClaimForm] = useState({
    claimant_name: '',
    claimant_id_number: '',
    claimant_year_section: '',
    claimant_department: '',
    claimant_description: '',
    status: 'Unclaimed' as ItemStatus,
    ownership_verified: false,
  });
  const [claimPhotoFile, setClaimPhotoFile] = useState<File | null>(null);
  const [claimPreviewUrl, setClaimPreviewUrl] = useState<string | null>(null);
  const [clearClaimPhoto, setClearClaimPhoto] = useState(false);
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimErrorMsg, setClaimErrorMsg] = useState('');
  const [claimFieldErrors, setClaimFieldErrors] = useState<FieldErrors>({});

  // Edit item modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    finder_name: '',
    department: '',
    year_section: '',
    location_found: '',
    date_received: '',
    item_name: '',
    item_description: '',
    consent_given: false,
  });
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFieldErrors, setEditFieldErrors] = useState<FieldErrors>({});

  // Delete modal state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const syncFormFromItem = useCallback((loaded: Item) => {
    setClaimForm({
      claimant_name: loaded.claimant_name || '',
      claimant_id_number: loaded.claimant_id_number || '',
      claimant_year_section: loaded.claimant_year_section || '',
      claimant_department: loaded.claimant_department || '',
      claimant_description: loaded.claimant_description || '',
      status: loaded.status,
      ownership_verified: loaded.ownership_verified,
    });
    setClaimPhotoFile(null);
    setClaimPreviewUrl(loaded.claimant_photo || null);
    setClearClaimPhoto(false);

    setEditForm({
      finder_name: loaded.finder_name,
      department: loaded.department,
      year_section: loaded.year_section,
      location_found: loaded.location_found,
      date_received: loaded.date_received,
      item_name: loaded.item_name,
      item_description: loaded.item_description,
      consent_given: loaded.consent_given,
    });
    setEditPhotoFile(null);
  }, []);

  const loadItem = useCallback(async () => {
    if (!itemId) return;
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchItemById(itemId);
      setItem(data);
      syncFormFromItem(data);
    } catch (err) {
      setLoadError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [itemId, syncFormFromItem]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  useEffect(() => {
    return () => {
      if (claimPreviewUrl && claimPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(claimPreviewUrl);
      }
    };
  }, [claimPreviewUrl]);

  const handleClaimPhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (claimPreviewUrl && claimPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(claimPreviewUrl);
    }
    setClaimPhotoFile(file);
    setClearClaimPhoto(false);
    setClaimPreviewUrl(file ? URL.createObjectURL(file) : item?.claimant_photo || null);
  };

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;

    setClaimErrorMsg('');
    setClaimFieldErrors({});

    if (claimForm.status === 'Claimed') {
      const localErrors: FieldErrors = {};
      if (!claimForm.claimant_name.trim()) localErrors.claimant_name = ['This field is required to process a claim.'];
      if (!claimForm.claimant_id_number.trim()) localErrors.claimant_id_number = ['This field is required to process a claim.'];
      if (!claimForm.claimant_year_section.trim()) localErrors.claimant_year_section = ['This field is required to process a claim.'];
      if (!claimForm.claimant_department.trim()) localErrors.claimant_department = ['This field is required to process a claim.'];
      if (!claimForm.claimant_description.trim()) localErrors.claimant_description = ['This field is required to process a claim.'];
      if (!claimForm.ownership_verified) {
        localErrors.ownership_verified = ['Verify ownership before marking this item as claimed.'];
      }
      if (Object.keys(localErrors).length > 0) {
        setClaimFieldErrors(localErrors);
        setClaimErrorMsg('Please complete all required claimant fields and verify ownership.');
        return;
      }
    }

    const payload = new FormData();
    payload.append('claimant_name', claimForm.claimant_name.trim());
    payload.append('claimant_id_number', claimForm.claimant_id_number.trim());
    payload.append('claimant_year_section', claimForm.claimant_year_section.trim());
    payload.append('claimant_department', claimForm.claimant_department.trim());
    payload.append('claimant_description', claimForm.claimant_description.trim());
    payload.append('status', claimForm.status);
    payload.append('ownership_verified', claimForm.ownership_verified ? 'true' : 'false');
    if (clearClaimPhoto) {
      payload.append('clear_claimant_photo', 'true');
    }
    if (claimPhotoFile) {
      payload.append('claimant_photo', claimPhotoFile);
    }

    setClaimSubmitting(true);
    try {
      const res = await processClaim(item.id, payload);
      setItem(res.item);
      syncFormFromItem(res.item);
      showToast(res.message || 'Claim record updated.', 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      setClaimErrorMsg(parsed.message);
      setClaimFieldErrors(parsed.errors);
      showToast(parsed.message, 'error');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setEditFieldErrors({});
    setEditSubmitting(true);

    const payload = new FormData();
    payload.append('finder_name', editForm.finder_name.trim());
    payload.append('department', editForm.department.trim());
    payload.append('year_section', editForm.year_section.trim());
    payload.append('location_found', editForm.location_found.trim());
    payload.append('date_received', editForm.date_received);
    payload.append('item_name', editForm.item_name.trim());
    payload.append('item_description', editForm.item_description.trim());
    payload.append('consent_given', editForm.consent_given ? 'true' : 'false');
    if (editPhotoFile) {
      payload.append('finder_photo', editPhotoFile);
    }

    try {
      const res = await updateItem(item.id, payload);
      setItem(res.item);
      syncFormFromItem(res.item);
      setEditOpen(false);
      showToast(res.message || 'Item updated successfully.', 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      setEditFieldErrors(parsed.errors);
      showToast(parsed.message, 'error');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setDeleting(true);
    try {
      await deleteItem(item.id);
      showToast('Item deleted from inventory.', 'info');
      navigate('/staff');
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading item details..." />;
  }

  if (loadError || !item) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-red-700">{loadError || 'Item not found.'}</p>
        <Link
          to="/staff"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/staff"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0455e2] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0455e2] hover:bg-blue-50 sm:text-sm"
          >
            <Edit3 className="h-4 w-4" />
            Edit Item
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 sm:text-sm"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Selected Item Details */}
      <section className="grid gap-6 rounded-2xl border border-blue-100 bg-white p-6 shadow-xs lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Selected Item Details · #{item.id}
              </p>
              <h1 className="text-2xl font-bold text-[#0455e2]">{item.item_name}</h1>
            </div>
            <StatusBadge status={item.status} />
          </div>

          <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
            {item.item_description}
          </p>

          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0455e2]" />
              <div>
                <p className="text-xs text-slate-500">Date Received</p>
                <p className="font-semibold text-slate-900">{item.date_received}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0455e2]" />
              <div>
                <p className="text-xs text-slate-500">Location Found</p>
                <p className="font-semibold text-slate-900">{item.location_found}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <UserIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#0455e2]" />
              <div>
                <p className="text-xs text-slate-500">Finder Info</p>
                <p className="font-semibold text-slate-900">
                  {item.finder_name} · {item.department} · {item.year_section}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0455e2]" />
              <div>
                <p className="text-xs text-slate-500">Photo Consent &amp; Claim Date</p>
                <p className="font-semibold text-slate-900">
                  {item.consent_given ? 'Consent Obtained' : 'No Photo Consent'}
                  {item.date_claimed ? ` · Claimed ${item.date_claimed}` : ''}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center lg:col-span-4">
          <div className="flex h-60 items-center justify-center overflow-hidden rounded-xl border border-blue-200 bg-blue-50/40">
            {item.finder_photo ? (
              <img
                src={item.finder_photo}
                alt={`Found item: ${item.item_name}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <ImageOff className="h-10 w-10 text-[#0455e2]/40" />
                <span className="text-xs font-medium text-slate-500">No finder photo</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Process Claim Form */}
      <section className="rounded-2xl border border-blue-100 border-t-4 border-t-[#e99620] bg-white p-6 shadow-xs">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#0455e2]">Process Claim</h2>
            <p className="text-sm text-slate-500">
              Record claimant identity, compare item description, and verify ownership before marking as Claimed.
            </p>
          </div>
          {item.ownership_verified && item.status === 'Claimed' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              Verified Claim ({item.date_claimed})
            </span>
          )}
        </div>

        {claimErrorMsg && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {claimErrorMsg}
          </div>
        )}

        <form onSubmit={handleClaimSubmit} className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Claimant Name</label>
              <input
                type="text"
                value={claimForm.claimant_name}
                onChange={(e) => setClaimForm((p) => ({ ...p, claimant_name: e.target.value }))}
                placeholder="Claimant full name"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
              />
              {claimFieldErrors.claimant_name?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Student ID No.</label>
                <input
                  type="text"
                  value={claimForm.claimant_id_number}
                  onChange={(e) =>
                    setClaimForm((p) => ({ ...p, claimant_id_number: e.target.value }))
                  }
                  placeholder="Student ID number"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
                />
                {claimFieldErrors.claimant_id_number?.map((err) => (
                  <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Year &amp; Section
                </label>
                <input
                  type="text"
                  value={claimForm.claimant_year_section}
                  onChange={(e) =>
                    setClaimForm((p) => ({ ...p, claimant_year_section: e.target.value }))
                  }
                  placeholder="Year and section"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
                />
                {claimFieldErrors.claimant_year_section?.map((err) => (
                  <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Department</label>
              <input
                type="text"
                value={claimForm.claimant_department}
                onChange={(e) =>
                  setClaimForm((p) => ({ ...p, claimant_department: e.target.value }))
                }
                placeholder="Department"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
              />
              {claimFieldErrors.claimant_department?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Upload Claimant / ID Photo
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#0455e2]/50 bg-blue-50/50 px-4 py-2.5 text-xs font-semibold text-[#0455e2] hover:bg-blue-50">
                <Camera className="h-4 w-4" />
                <span>{claimPhotoFile ? claimPhotoFile.name : 'Choose claimant photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleClaimPhotoChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Claimant&apos;s Description of Item
              </label>
              <textarea
                rows={3}
                value={claimForm.claimant_description}
                onChange={(e) =>
                  setClaimForm((p) => ({ ...p, claimant_description: e.target.value }))
                }
                placeholder="Describe identifying details provided by the claimant"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0455e2] focus:ring-2 focus:ring-[#0455e2]/20 focus:outline-none"
              />
              {claimFieldErrors.claimant_description?.map((err) => (
                <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700">Claimant Photo Preview</h3>
                {claimPreviewUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setClaimPhotoFile(null);
                      setClaimPreviewUrl(null);
                      setClearClaimPhoto(true);
                    }}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Clear photo
                  </button>
                )}
              </div>
              <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border-4 border-[#0455e2] bg-slate-50">
                {claimPreviewUrl ? (
                  <img
                    src={claimPreviewUrl}
                    alt="Claimant verification preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <ImageOff className="h-9 w-9 text-[#0455e2]/40" />
                    <span className="text-xs text-slate-500">No claimant photo uploaded</span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4 rounded-xl bg-slate-50 p-4">
              <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 uppercase">
                    Item Status
                  </label>
                  <select
                    value={claimForm.status}
                    onChange={(e) =>
                      setClaimForm((p) => ({ ...p, status: e.target.value as ItemStatus }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#0455e2] focus:outline-none"
                  >
                    <option value="Unclaimed">Unclaimed</option>
                    <option value="Claimed">Claimed</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={claimSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#e99620] px-5 py-2.5 text-sm font-bold text-[#172033] shadow-xs transition hover:bg-[#fcfc03] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {claimSubmitting ? 'Saving...' : 'Update & Save Claim'}
                </button>
              </div>

              <div>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={claimForm.ownership_verified}
                    onChange={(e) =>
                      setClaimForm((p) => ({ ...p, ownership_verified: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-[#0455e2] focus:ring-[#0455e2]"
                  />
                  <span>Ownership verified by OSAS staff</span>
                </label>
                {claimFieldErrors.ownership_verified?.map((err) => (
                  <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
                ))}
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Edit Item Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Edit Item Intake Record</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Item Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.item_name}
                    onChange={(e) => setEditForm((p) => ({ ...p, item_name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {editFieldErrors.item_name?.map((err) => (
                    <p key={err} className="mt-1 text-xs text-red-600">{err}</p>
                  ))}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Location Found
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.location_found}
                    onChange={(e) => setEditForm((p) => ({ ...p, location_found: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Finder Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.finder_name}
                    onChange={(e) => setEditForm((p) => ({ ...p, finder_name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
                  <input
                    type="text"
                    required
                    value={editForm.department}
                    onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Year &amp; Section
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.year_section}
                    onChange={(e) => setEditForm((p) => ({ ...p, year_section: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Date Received
                  </label>
                  <input
                    type="date"
                    required
                    value={editForm.date_received}
                    onChange={(e) => setEditForm((p) => ({ ...p, date_received: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Replace Item Photo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditPhotoFile(e.target.files?.[0] || null)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Item Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={editForm.item_description}
                  onChange={(e) => setEditForm((p) => ({ ...p, item_description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={editForm.consent_given}
                  onChange={(e) => setEditForm((p) => ({ ...p, consent_given: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#0455e2]"
                />
                Finder consent for photography obtained
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="rounded-xl bg-[#0455e2] px-5 py-2 text-sm font-semibold text-white hover:bg-[#033ea8] disabled:opacity-60"
                >
                  {editSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteOpen}
        title="Delete Lost Item Record"
        description={`Are you sure you want to permanently delete "${item.item_name}"? This action cannot be undone.`}
        confirmLabel="Delete Item"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
