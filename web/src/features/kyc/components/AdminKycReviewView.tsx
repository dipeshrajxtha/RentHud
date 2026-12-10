import { useState, useEffect, useCallback } from 'react';
import {
  FileCheck2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  Eye,
  X,
  ShieldCheck,
} from 'lucide-react';
import { kycService, type KycSubmissionData } from '../kyc.service';
import { ModernModal } from '@/components/ui';

interface AdminKycReviewViewProps {
  accessToken: string;
  onKycCountChange?: (pendingCount: number) => void;
  onKycReviewed?: () => void;
}

interface DocumentThumbProps {
  url: string;
  label: string;
  title: string;
  onOpen: (image: { url: string; title: string }) => void;
}

function DocumentThumb({ url, label, title, onOpen }: DocumentThumbProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onOpen({ url, title: `${label} — ${title}` })}
      className="group overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition-[border-color,box-shadow] hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      aria-label={`Open ${label} for ${title}`}
    >
      <span className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100">
        {imgError ? (
          <span className="flex flex-col items-center gap-1 px-2 text-center text-[11px] font-medium text-slate-500">
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>Preview unavailable</span>
          </span>
        ) : (
          <img
            src={url}
            alt={`${label} for ${title}`}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 transition-colors group-hover:bg-slate-950/30">
          <Eye
            className="h-5 w-5 text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          />
        </span>
      </span>
      <span className="flex items-center justify-between gap-2 border-t border-slate-100 px-2.5 py-2">
        <span className="truncate text-[11px] font-semibold text-slate-700">{label}</span>
        <span className="text-[11px] font-medium text-blue-700">View</span>
      </span>
    </button>
  );
}

export function AdminKycReviewView({ accessToken, onKycCountChange, onKycReviewed }: AdminKycReviewViewProps) {
  const [submissions, setSubmissions] = useState<KycSubmissionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'tenant' | 'landlord'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [zoomedImage, setZoomedImage] = useState<{ url: string; title: string } | null>(null);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchKycList = useCallback(async () => {
    setLoading(true);
    setActionError(null);
    try {
      const data = await kycService.adminListKyc(undefined, accessToken);
      setSubmissions(data);
      const pendingCount = data.filter((s) => s.status === 'pending').length;
      onKycCountChange?.(pendingCount);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to load KYC verification queue.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, onKycCountChange]);

  useEffect(() => {
    fetchKycList();
  }, [fetchKycList]);

  useEffect(() => {
    if (!zoomedImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomedImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedImage]);

  const handleApprove = async (id: string) => {
    setActionLoading(true);
    setActionError(null);
    try {
      await kycService.adminApproveKyc(id, accessToken);
      await fetchKycList();
      onKycReviewed?.();
    } catch (err: any) {
      setActionError(err.message || 'Failed to approve submission');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectingId) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await kycService.adminRejectKyc(
        rejectingId,
        rejectReason || 'Document verification failed',
        accessToken
      );
      setRejectingId(null);
      setRejectReason('');
      await fetchKycList();
      onKycReviewed?.();
    } catch (err: any) {
      setActionError(err.message || 'Failed to reject submission');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  const rejectedCount = submissions.filter((s) => s.status === 'rejected').length;

  const filtered = submissions.filter((sub) => {
    if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
    if (roleFilter !== 'all' && sub.userRole !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = sub.userName?.toLowerCase().includes(q);
      const matchEmail = sub.userEmail?.toLowerCase().includes(q);
      return matchName || matchEmail;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Editorial Identity Desk Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Trust &amp; Safety Audit Desk
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Identity verification desk
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
            Audit submitted citizenship certificates, police clearance reports, and Lalpurja property ownership deeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            {pendingCount} pending
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
            {approvedCount} verified
          </span>
          {rejectedCount > 0 && (
            <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900">
              {rejectedCount} rejected
            </span>
          )}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          <span className="leading-relaxed">{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="rounded-md p-1 text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter and search */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter submissions by status"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 scrollbar-none"
        >
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              aria-pressed={statusFilter === tab}
              className={`min-h-8 shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
              {tab === 'pending' && pendingCount > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-amber-900">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-col gap-2 sm:flex-row lg:max-w-md">
          <label className="sr-only" htmlFor="kyc-role-filter">
            Filter by account role
          </label>
          <select
            id="kyc-role-filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="all">All roles</option>
            <option value="tenant">Tenants</option>
            <option value="landlord">Landlords</option>
          </select>

          <div className="relative flex-1">
            <label htmlFor="kyc-search" className="sr-only">
              Search submissions by name or email
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              id="kyc-search"
              type="search"
              placeholder="Search name or email"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
      </div>

      {/* Submissions */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <span className="mx-auto mb-3 block h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <p className="text-sm text-slate-600">Loading KYC submissions…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <FileCheck2 className="mx-auto mb-3 h-10 w-10 text-slate-500" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900">No submissions found</h2>
          <p className="mt-1 text-xs text-slate-500">
            No KYC submissions match the selected filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((sub) => {
            const isPending = sub.status === 'pending';
            const isApproved = sub.status === 'approved';
            const isRejected = sub.status === 'rejected';

            return (
              <article
                key={sub.id}
                className={`rounded-xl border bg-white p-4 shadow-xs sm:p-5 ${
                  isPending ? 'border-amber-200' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-700 text-base font-semibold text-white">
                      {sub.userName ? sub.userName[0].toUpperCase() : 'U'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-display text-base font-semibold text-slate-950">
                          {sub.userName || 'Unnamed user'}
                        </h2>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            sub.userRole === 'landlord'
                              ? 'border-slate-300 bg-slate-100 text-slate-700'
                              : 'border-blue-200 bg-blue-50 text-blue-800'
                          }`}
                        >
                          {sub.userRole}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                        {sub.userEmail}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                        isApproved
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : isRejected
                          ? 'border-rose-200 bg-rose-50 text-rose-800'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      }`}
                    >
                      {isApproved && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      {isRejected && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
                      {isPending && <Clock className="h-3.5 w-3.5" aria-hidden="true" />}
                      {sub.status}
                    </span>

                    <span className="font-mono text-[11px] text-slate-500">
                      {(() => {
                        const parsed = sub.createdAt ? new Date(sub.createdAt) : null;
                        return parsed && !Number.isNaN(parsed.getTime())
                          ? parsed.toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : 'Submitted recently';
                      })()}
                    </span>
                  </div>
                </div>

                {isRejected && sub.rejectionReason && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="font-semibold">Rejection reason: </span>
                      {sub.rejectionReason}
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Submitted documents
                  </h3>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                    {sub.citizenshipFrontUrl && (
                      <DocumentThumb
                        url={sub.citizenshipFrontUrl}
                        label="Citizenship (front)"
                        title={sub.userName || 'Applicant'}
                        onOpen={setZoomedImage}
                      />
                    )}
                    {sub.citizenshipBackUrl && (
                      <DocumentThumb
                        url={sub.citizenshipBackUrl}
                        label="Citizenship (back)"
                        title={sub.userName || 'Applicant'}
                        onOpen={setZoomedImage}
                      />
                    )}
                    {sub.policeReportUrl && (
                      <DocumentThumb
                        url={sub.policeReportUrl}
                        label="Police report"
                        title={sub.userName || 'Applicant'}
                        onOpen={setZoomedImage}
                      />
                    )}
                    {sub.ownershipDocumentUrl && (
                      <DocumentThumb
                        url={sub.ownershipDocumentUrl}
                        label="Ownership deed"
                        title={sub.userName || 'Applicant'}
                        onOpen={setZoomedImage}
                      />
                    )}
                    {sub.businessRegistrationUrl && (
                      <DocumentThumb
                        url={sub.businessRegistrationUrl}
                        label="Business registration"
                        title={sub.userName || 'Applicant'}
                        onOpen={setZoomedImage}
                      />
                    )}
                  </div>
                </div>

                {isPending && (
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingId(sub.id);
                        setRejectReason('');
                      }}
                      disabled={actionLoading}
                      className="btn-secondary justify-center text-rose-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50"
                    >
                      Reject submission
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprove(sub.id)}
                      disabled={actionLoading}
                      className="btn-primary justify-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Approve and verify
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Image viewer */}
      <ModernModal
        isOpen={Boolean(zoomedImage)}
        onClose={() => setZoomedImage(null)}
        maxWidth="4xl"
        title={zoomedImage?.title ?? 'Document preview'}
        subtitle="KYC evidence document"
      >
        {zoomedImage && (
          <div className="flex min-h-[280px] items-center justify-center overflow-auto rounded-lg border border-slate-200 bg-slate-100 p-4">
            <img
              src={zoomedImage.url}
              alt={zoomedImage.title}
              className="max-h-[72vh] w-auto rounded-lg object-contain shadow-sm"
            />
          </div>
        )}
      </ModernModal>

      {/* Reject modal */}
      <ModernModal
        isOpen={Boolean(rejectingId)}
        onClose={() => {
          setRejectingId(null);
          setRejectReason('');
        }}
        title="Reject KYC submission"
        subtitle="Give a clear reason so the applicant knows what to re-upload."
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setRejectingId(null);
                setRejectReason('');
              }}
              disabled={actionLoading}
              className="btn-secondary justify-center disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRejectConfirm}
              disabled={actionLoading}
              className="btn-danger justify-center disabled:opacity-50"
            >
              {actionLoading ? 'Rejecting…' : 'Confirm rejection'}
            </button>
          </>
        }
      >
        <label htmlFor="kyc-reject-reason" className="block text-sm font-semibold text-slate-800">
          Rejection reason
        </label>
        <textarea
          id="kyc-reject-reason"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="For example: the citizenship photo is blurry or expired, or the police report is missing an official stamp."
          className="form-input mt-2 min-h-28 resize-y"
          rows={4}
        />
      </ModernModal>
    </div>
  );
}
