import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardSignature,
  MapPin,
  Package,
  Send,
} from 'lucide-react';
import { ClaimStatusBadge } from '../components/ClaimStatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { SignaturePad } from '../components/SignaturePad';
import { StudentForbiddenNotice } from '../components/StudentForbiddenNotice';
import { useToast } from '../context/ToastContext';
import { useStudentErrorHandler } from '../hooks/useStudentErrorHandler';
import {
  extractApiError,
  fetchStudentItemById,
  fetchStudentItemClaims,
  getApiStatusCode,
  submitStudentClaim,
} from '../services/api';
import type { FieldErrors, StudentClaim, StudentItem } from '../types';
import { formatDateTime } from '../utils/auth';

export function StudentItemDetailPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const { showToast } = useToast();
  const { forbiddenMessage, handleStudentError } = useStudentErrorHandler();

  const [item, setItem] = useState<StudentItem | null>(null);
  const [itemClaims, setItemClaims] = useState<StudentClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [signatureConsent, setSignatureConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const loadItemData = useCallback(async () => {
    if (!itemId) return;
    setLoading(true);
    setUnavailable(false);
    try {
      const [fetchedItem, fetchedClaims] = await Promise.all([
        fetchStudentItemById(itemId),
        fetchStudentItemClaims(itemId),
      ]);
      setItem(fetchedItem);
      setItemClaims(fetchedClaims);
    } catch (err) {
      const status = getApiStatusCode(err);
      if (status === 404) {
        setUnavailable(true);
        setItem(null);
      } else {
        handleStudentError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [itemId, handleStudentError]);

  useEffect(() => {
    void loadItemData();
  }, [loadItemData]);

  const activeClaim = itemClaims.find(
    (c) => c.status === 'submitted' || c.status === 'under_review',
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!itemId || !signatureFile || !signatureConsent) return;

    setSubmitError('');
    setFieldErrors({});
    setSubmitting(true);

    const formData = new FormData();
    formData.append('signature', signatureFile);
    formData.append('signature_consent', 'true');

    try {
      const res = await submitStudentClaim(itemId, formData);
      showToast(res.message || 'Claim request submitted to OSAS.', 'success');
      setItemClaims((prev) => [res.claim, ...prev]);
      setSignatureFile(null);
      setSignatureConsent(false);
    } catch (err) {
      const status = getApiStatusCode(err);
      if (status === 401 || status === 403) {
        handleStudentError(err);
        return;
      }
      const parsed = extractApiError(err);
      setSubmitError(parsed.message);
      setFieldErrors(parsed.errors);
      if (status === 404 || status === 409) {
        void loadItemData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (forbiddenMessage) {
    return <StudentForbiddenNotice message={forbiddenMessage} />;
  }

  if (loading) {
    return <LoadingSpinner label="Loading item details..." />;
  }

  if (unavailable || !item) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Item No Longer Available</h1>
        <p className="mt-2 text-sm text-slate-600">
          This item has already been claimed or is no longer listed in unclaimed inventory.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/student/items"
            className="rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
          >
            Browse Unclaimed Items
          </Link>
          <Link
            to="/student/dashboard"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const canSubmit = Boolean(signatureFile && signatureConsent && !submitting);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/student/items"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0455e2] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Items
        </Link>
      </div>

      {/* Item Overview */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-blue-50 p-3 text-[#0455e2]">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{item.item_name}</h1>
              <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#0455e2]" />
                  {item.location_found}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#e99620]" />
                  Received {item.date_received}
                </span>
              </div>
            </div>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300">
            Unclaimed
          </span>
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 p-4">
          <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Item Description
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">
            {item.item_description}
          </p>
        </div>
      </section>

      {/* Active Claim Notice or Submission Form */}
      {activeClaim ? (
        <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Active Claim Submitted for This Item
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Submitted on {formatDateTime(activeClaim.submitted_at)}. OSAS staff will review
                  your request and notify you of the decision. Approval is processed as the
                  in-office handoff.
                </p>
              </div>
            </div>
            <ClaimStatusBadge status={activeClaim.status} />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/student/claims"
              className="rounded-xl bg-[#0455e2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#033ea8]"
            >
              Manage in My Claims
            </Link>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-xs">
          <div className="mb-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[#0455e2]">
              <ClipboardSignature className="h-5 w-5" />
              Submit Ownership Claim
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Review the consent statement and provide your e-signature below. No file evidence
              attachments are required.
            </p>
          </div>

          {submitError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Consent Statement */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="text-xs font-semibold tracking-wider text-[#0455e2] uppercase">
                E-Signature Consent Statement
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                I affirm that I am the rightful owner of this item and consent to OSAS collecting
                and storing my e-signature for claim verification and the official OSAS printable
                claim slip if approved. If my claim is declined or withdrawn, my e-signature will be
                deleted. Claim approval represents the completed in-office handoff at OSAS.
              </p>

              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-slate-900">
                <input
                  type="checkbox"
                  checked={signatureConsent}
                  onChange={(e) => setSignatureConsent(e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0455e2] focus:ring-[#0455e2]"
                />
                <span>I agree to the consent statement above.</span>
              </label>
              {fieldErrors.signature_consent?.map((err) => (
                <p key={err} className="mt-1.5 text-xs font-medium text-red-600">
                  {err}
                </p>
              ))}
            </div>

            {/* Signature Capture */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-900">
                Student E-Signature <span className="text-red-500">*</span>
              </label>
              <SignaturePad
                onChange={setSignatureFile}
                disabled={submitting}
                error={fieldErrors.signature?.[0]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                {!signatureConsent || !signatureFile
                  ? 'Accept the consent statement and provide your e-signature to enable submission.'
                  : 'Ready to submit your claim to OSAS.'}
              </p>
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0455e2] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#033ea8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting Claim...' : 'Submit Claim'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Previous Claims History for this Item (e.g. declined or withdrawn) */}
      {itemClaims.length > 0 && !activeClaim && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800">Your Previous Claims on This Item</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {itemClaims.map((c) => (
              <div key={c.id} className="flex items-center justify-between py-2.5 text-xs">
                <span className="text-slate-600">
                  Submitted {formatDateTime(c.submitted_at)}
                </span>
                <ClaimStatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
