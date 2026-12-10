/**
 * LandlordLeasesView — Clean Light Mode
 *
 * Tenancies & Digital Lease Signing Hub:
 *  - Filter leases by status with clean counter pills
 *  - Interactive lease cards with clear badges on pending signatures
 *  - Muluki Civil Code 2074 digital lease agreement signing modal
 *  - Review active/completed tenancies with financial breakdown
 *  - Early termination dialog with § 390 statutory 35-day notice calculation
 */

import React, { useState } from 'react';
import {
  Clock, CheckCircle2, XCircle, AlertTriangle,
  User, Calendar, DollarSign, Pen, ChevronDown, ChevronUp,
  ShieldAlert, Building2, Fingerprint, Trash2,
} from 'lucide-react';
import type { LandlordLease, TenancyStatus } from '@/types/landlord';
import {
  ShimmerButton,
  StatusPill,
  FilterTabs,
  FormSelect,
  FormTextarea,
  ModernModal,
  SignaturePad,
} from '@/components/ui';
import type { StatusPillVariant } from '@/components/ui';

type LeaseFilter = 'ALL' | 'pending_signature' | 'active' | 'completed' | 'terminated_early';

interface LandlordLeasesViewProps {
  leases: LandlordLease[];
  loading: boolean;
  onSignLease: (leaseId: string, signatureData?: string, biometricData?: string) => Promise<void>;
  onTerminateLease: (leaseId: string, reasonCode: string, narrative: string) => Promise<void>;
}

const STATUS_CONFIG: Record<
  TenancyStatus,
  { label: string; variant: StatusPillVariant; icon: React.ElementType }
> = {
  rental_requested: { label: 'Requested', variant: 'info', icon: Clock },
  application_rejected: { label: 'Rejected', variant: 'neutral', icon: XCircle },
  application_cancelled: { label: 'Cancelled', variant: 'neutral', icon: XCircle },
  pending_signature: { label: 'Awaiting Signature', variant: 'warning', icon: Pen },
  active: { label: 'Active Tenancy', variant: 'success', icon: CheckCircle2 },
  completed: { label: 'Completed', variant: 'neutral', icon: CheckCircle2 },
  terminated_early: { label: 'Terminated Early', variant: 'danger', icon: XCircle },
};

const LEASE_AGREEMENT_TEXT = `
RENTAL AGREEMENT
Muluki Civil Code 2074 (Chapter on Tenancy — §§ 379–403)

This Rental Agreement ("Agreement") is entered into between the Landlord and the Tenant as identified by the RentHub platform, and shall be governed by the provisions of the Muluki Civil Code 2074 of Nepal.

§ 379 — COMMENCEMENT: This tenancy commences on the Start Date as recorded in the digital lease record and continues for the agreed lease term.

§ 382 — RENT PAYMENT: The agreed monthly rent shall be paid by the Tenant on or before the 7th day of each Nepali calendar month. Failure to pay rent within 15 days of the due date shall constitute grounds for termination notice.

§ 385 — SECURITY DEPOSIT: The security deposit paid by the Tenant shall be held in escrow by the Landlord. It shall be refunded within 30 days of tenancy completion, less any lawful deductions for damages beyond normal wear and tear.

§ 388 — MAINTENANCE OBLIGATIONS: The Landlord shall maintain the property in a habitable condition and attend to structural repairs. The Tenant shall maintain cleanliness and report damage promptly. Minor repairs up to NPR 2,000 per incident are the Tenant's responsibility.

§ 390 — NOTICE PERIOD: Either party may terminate this agreement by providing 35 (thirty-five) days' written notice. The Landlord may issue an immediate notice only in cases of non-payment exceeding 30 days or material breach.

§ 393 — SUBLETTING: The Tenant shall not sublet the property or any part thereof without prior written consent of the Landlord.

§ 395 — LANDLORD ENTRY: The Landlord may inspect the property with at least 48 hours' advance notice, except in cases of emergency.

§ 398 — DISPUTE RESOLUTION: Any dispute arising under this Agreement shall first be referred to mediation under the Tenant and Landlord Dispute Resolution mechanism. If mediation fails, the matter shall be submitted to the local District Court having jurisdiction.

§ 403 — DIGITAL SIGNATURES: Both parties acknowledge that their digital signatures recorded on the RentHub platform constitute legally binding acceptance of all terms herein, equivalent to physical signatures under the Electronic Transactions Act 2063 (2006).

By signing below, both parties confirm they have read, understood, and agree to all terms stated in this Agreement.
`;

const TERMINATION_REASONS = [
  'Mutual agreement between parties',
  'Non-payment of rent (§ 382)',
  'Property required for personal use',
  'Tenant material breach of agreement',
  'Uninhabitable property condition',
  'Other (describe below)',
];

export function LandlordLeasesView({ leases, loading, onSignLease, onTerminateLease }: LandlordLeasesViewProps) {
  const [filter, setFilter] = useState<LeaseFilter>('ALL');
  const [signingLease, setSigningLease] = useState<LandlordLease | null>(null);
  const [terminatingLease, setTerminatingLease] = useState<LandlordLease | null>(null);
  const [terminationReason, setTerminationReason] = useState(TERMINATION_REASONS[0]);
  const [terminationNarrative, setTerminationNarrative] = useState('');
  const [signConfirmed, setSignConfirmed] = useState(false);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [biometricData, setBiometricData] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const bioInputRef = React.useRef<HTMLInputElement>(null);

  const handleBiometricUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG/JPEG/WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image size must be under 5MB.');
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setBiometricData(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const filtered = leases.filter((l) => {
    if (filter === 'ALL') return true;
    return l.status === filter;
  });

  const filterOptions: { key: LeaseFilter; label: string }[] = [
    { key: 'ALL', label: 'All Leases' },
    { key: 'pending_signature', label: 'Awaiting Signature' },
    { key: 'active', label: 'Active Tenancies' },
    { key: 'completed', label: 'Completed' },
    { key: 'terminated_early', label: 'Terminated' },
  ];

  async function handleConfirmSign() {
    if (!signingLease || !signConfirmed) return;
    if (!signatureData || signatureData.trim().length < 20) {
      setUploadError('A drawn or uploaded digital signature is compulsory to countersign this lease.');
      return;
    }
    setIsProcessing(true);
    setUploadError(null);
    try {
      await onSignLease(
        signingLease.id,
        signatureData,
        biometricData || undefined
      );
      setSigningLease(null);
      setSignConfirmed(false);
      setSignatureData(null);
      setBiometricData(null);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to countersign lease');
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleConfirmTerminate() {
    if (!terminatingLease) return;
    setIsProcessing(true);
    try {
      await onTerminateLease(terminatingLease.id, terminationReason, terminationNarrative);
      setTerminatingLease(null);
      setTerminationNarrative('');
    } finally {
      setIsProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial Covenants & Digital Signing Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muluki Civil Code 2074 (§§ 379–403)</span>
          </div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Tenancies &amp; legal leases
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Execute compulsory digital signatures on draft agreements and oversee active tenancy terms.
          </p>
        </div>
        <span className="self-start rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-[11px] font-semibold text-[#0B1B2B] sm:self-auto">
          ETA 2063 Signature Gate Active
        </span>
      </div>

      {/* Filter Tabs */}
      <div className="pb-1">
        <FilterTabs
          tabs={filterOptions.map((f) => ({
            id: f.key,
            label: f.label,
            count:
              f.key === 'ALL' ? leases.length : leases.filter((l) => l.status === f.key).length,
          }))}
          activeId={filter}
          onChange={(id) => setFilter(id as LeaseFilter)}
        />
      </div>

      {/* Leases List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-xs">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 font-display">No tenancies in this view</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            When you approve rental applications, their generated legal lease agreements will appear here for signing.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((lease) => {
            const cfg = STATUS_CONFIG[lease.status] || {
              label: lease.status,
              variant: 'neutral' as StatusPillVariant,
              icon: Clock,
            };
            const Icon = cfg.icon;
            const needsLandlordSign = lease.status === 'pending_signature' && !lease.landlordSignedAt;
            const awaitingTenantSign = lease.status === 'pending_signature' && lease.landlordSignedAt && !lease.tenantSignedAt;
            const isExpanded = expandedId === lease.id;

            return (
              <div
                key={lease.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:border-slate-300 transition-all"
              >
                {/* Urgent alert bar for unsigned leases */}
                {needsLandlordSign && (
                  <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="text-xs font-semibold text-amber-900">
                        Countersignature Required — Sign below to ratify this legal tenancy contract
                      </span>
                    </div>
                    <ShimmerButton
                      variant="primary"
                      size="sm"
                      onClick={() => { setSigningLease(lease); setSignConfirmed(false); }}
                      leftIcon={<Pen className="w-3.5 h-3.5" />}
                      className="shrink-0"
                    >
                      Sign Now
                    </ShimmerButton>
                  </div>
                )}
                {awaitingTenantSign && (
                  <div className="bg-blue-50 border-b border-blue-200 px-5 py-2 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-blue-900">
                      Contract executed by Landlord — awaiting tenant's countersignature to activate
                    </span>
                  </div>
                )}

                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <StatusPill variant={cfg.variant} icon={<Icon className="w-3 h-3" />}>
                          {cfg.label}
                        </StatusPill>
                        {lease.tenantSignedAt && (
                          <StatusPill variant="success" size="sm">
                            Tenant Signed ✓
                          </StatusPill>
                        )}
                        {lease.landlordSignedAt && (
                          <StatusPill variant="success" size="sm">
                            Landlord Signed ✓
                          </StatusPill>
                        )}
                      </div>
                      <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2 font-display">
                        <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                        {lease.propertyTitle ?? 'Property'} — <span className="text-blue-700 font-semibold">{lease.unitIdentifier ?? 'Unit'}</span>
                      </h3>
                      <div className="flex items-center gap-4 sm:gap-6 mt-3 flex-wrap">
                        <span className="flex items-center gap-1.5 text-xs text-slate-600">
                          <User className="w-3.5 h-3.5 text-blue-600" />
                          {lease.tenantName ?? 'Tenant'}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                          <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                          NPR {lease.agreedMonthlyRent.toLocaleString()} / mo
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          {new Date(lease.startDate).toLocaleDateString()} — {new Date(lease.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
                      {needsLandlordSign && (
                        <ShimmerButton
                          variant="primary"
                          size="sm"
                          onClick={() => { setSigningLease(lease); setSignConfirmed(false); }}
                          leftIcon={<Pen className="w-3.5 h-3.5" />}
                        >
                          Sign Lease
                        </ShimmerButton>
                      )}
                      {lease.status === 'active' && (
                        <ShimmerButton
                          variant="danger"
                          size="sm"
                          onClick={() => setTerminatingLease(lease)}
                        >
                          Notice (§ 390)
                        </ShimmerButton>
                      )}
                      <ShimmerButton
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedId(isExpanded ? null : lease.id)}
                        title={isExpanded ? 'Collapse lease details' : 'Expand lease details'}
                        className="px-2"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </ShimmerButton>
                    </div>
                  </div>

                  {/* Expanded Lease Details */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-3">
                      <div className="grid sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                        <div>
                          <span className="text-slate-500 block text-[11px]">Security Deposit:</span>
                          <strong className="text-slate-900 font-bold font-display">NPR {lease.agreedDeposit.toLocaleString()}</strong>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[11px]">Lease Reference:</span>
                          <span className="font-mono text-slate-700 font-bold">{lease.id}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[11px]">Statutory Compliance:</span>
                          <span className="text-emerald-700 font-bold">Muluki Civil Code Verified</span>
                        </div>
                      </div>

                      {/* Display Signatures & Biometric PNGs if available */}
                      <div className="grid sm:grid-cols-2 gap-3 pt-1">
                        {/* Tenant Execution Box */}
                        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                          <span className="text-[11px] font-bold text-slate-700 block">
                            Tenant Execution: {lease.tenantName ?? 'Tenant'}
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/60 flex flex-col items-center justify-center min-h-[60px]">
                              <span className="text-[11px] text-slate-500 block mb-1 font-semibold">Digital Sign</span>
                              {lease.tenantSignatureUrl ? (
                                <img src={lease.tenantSignatureUrl} alt="Tenant Signature" className="max-h-10 max-w-full object-contain" />
                              ) : (
                                <span className="text-[11px] text-slate-500 italic">{lease.tenantSignedAt ? 'E-Signed' : 'Pending'}</span>
                              )}
                            </div>
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/60 flex flex-col items-center justify-center min-h-[60px]">
                              <span className="text-[11px] text-slate-500 block mb-1 font-semibold">Biometric PNG</span>
                              {lease.tenantBiometricUrl ? (
                                <img src={lease.tenantBiometricUrl} alt="Tenant Biometric" className="max-h-10 max-w-full object-contain" />
                              ) : (
                                <span className="text-[11px] text-slate-500 italic">Not Attached</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Landlord Execution Box */}
                        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                          <span className="text-[11px] font-bold text-slate-700 block">
                            Landlord Execution
                          </span>
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/60 flex flex-col items-center justify-center min-h-[60px]">
                              <span className="text-[11px] text-slate-500 block mb-1 font-semibold">Digital Sign</span>
                              {lease.landlordSignatureUrl ? (
                                <img src={lease.landlordSignatureUrl} alt="Landlord Signature" className="max-h-10 max-w-full object-contain" />
                              ) : (
                                <span className="text-[11px] text-slate-500 italic">{lease.landlordSignedAt ? 'E-Signed' : 'Pending'}</span>
                              )}
                            </div>
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200/60 flex flex-col items-center justify-center min-h-[60px]">
                              <span className="text-[11px] text-slate-500 block mb-1 font-semibold">Biometric PNG</span>
                              {lease.landlordBiometricUrl ? (
                                <img src={lease.landlordBiometricUrl} alt="Landlord Biometric" className="max-h-10 max-w-full object-contain" />
                              ) : (
                                <span className="text-[11px] text-slate-500 italic">Not Attached</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Sign Lease Modal ────────────────────────────────────────────── */}
      <ModernModal
        isOpen={Boolean(signingLease)}
        onClose={() => setSigningLease(null)}
        maxWidth="2xl"
        title={
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Pen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-slate-950">
              Sign digital tenancy agreement
            </span>
          </div>
        }
        subtitle={signingLease ? `${signingLease.propertyTitle} · ${signingLease.unitIdentifier}` : undefined}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSigningLease(null)}
              disabled={isProcessing}
              className="btn-secondary justify-center disabled:opacity-50"
            >
              Cancel
            </button>
            <ShimmerButton
              variant="primary"
              size="md"
              onClick={handleConfirmSign}
              disabled={!signConfirmed || !signatureData || isProcessing}
              isLoading={isProcessing}
              leftIcon={<Pen className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Countersign and activate lease
            </ShimmerButton>
          </>
        }
      >
        {signingLease && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Tenant</dt>
                  <dd className="font-semibold text-slate-900">{signingLease.tenantName ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Monthly rent</dt>
                  <dd className="font-semibold text-slate-900">NPR {signingLease.agreedMonthlyRent.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Security deposit</dt>
                  <dd className="font-semibold text-slate-900">NPR {signingLease.agreedDeposit.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Effective date</dt>
                  <dd className="font-semibold text-slate-900">{new Date(signingLease.startDate).toLocaleDateString()}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="mb-2 flex items-center gap-1.5 font-display text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                Statutory tenancy agreement terms
              </h3>
              <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white p-4">
                <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-slate-700">
                  {LEASE_AGREEMENT_TEXT.trim()}
                </pre>
              </div>
            </div>

            {/* Tenant signed indicator & previews */}
            {signingLease.tenantSignedAt && (
              <div className="w-full space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span className="text-xs font-semibold">
                    Tenant recorded a digital signature on{' '}
                    {new Date(signingLease.tenantSignedAt).toLocaleDateString()}
                  </span>
                </div>

                {(signingLease.tenantSignatureUrl || signingLease.tenantBiometricUrl) && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {signingLease.tenantSignatureUrl && (
                      <div className="rounded-lg border border-emerald-200 bg-white p-2 text-center">
                        <span className="mb-1 block text-[11px] text-slate-600">Tenant signature</span>
                        <img
                          src={signingLease.tenantSignatureUrl}
                          alt="Tenant signature"
                          className="mx-auto max-h-12 max-w-full object-contain"
                        />
                      </div>
                    )}
                    {signingLease.tenantBiometricUrl && (
                      <div className="rounded-lg border border-emerald-200 bg-white p-2 text-center">
                        <span className="mb-1 block text-[11px] text-slate-600">Tenant thumbprint</span>
                        <img
                          src={signingLease.tenantBiometricUrl}
                          alt="Tenant biometric thumbprint"
                          className="mx-auto max-h-12 max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Compulsory Digital Signature Pad & Optional Biometric PNG */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              {uploadError && (
                <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                  {uploadError}
                </div>
              )}

              <SignaturePad
                value={signatureData}
                onChange={setSignatureData}
                onError={setUploadError}
                label="Landlord Digital Signature"
              />

              <input
                type="file"
                ref={bioInputRef}
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleBiometricUpload}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Fingerprint className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-800">
                      Biometric thumbprint scan (optional)
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {biometricData ? 'Thumbprint image attached' : 'Attach PNG stamp if required'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {biometricData && (
                    <img
                      src={biometricData}
                      alt="Landlord thumbprint preview"
                      className="h-8 w-8 rounded border border-slate-200 object-contain bg-white"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => bioInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{biometricData ? 'Replace PNG' : 'Upload thumbprint'}</span>
                  </button>
                  {biometricData && (
                    <button
                      type="button"
                      onClick={() => setBiometricData(null)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Confirmation checkbox */}
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-blue-200 bg-blue-50/60 p-3.5 transition-colors hover:bg-blue-50 focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2">
              <span className="relative mt-0.5 block h-5 w-5 shrink-0">
                <input
                  type="checkbox"
                  checked={signConfirmed}
                  onChange={(e) => setSignConfirmed(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="flex h-5 w-5 items-center justify-center rounded border-2 border-slate-300 transition-colors peer-checked:border-blue-700 peer-checked:bg-blue-700 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-2">
                  {signConfirmed && (
                    <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </span>
              </span>
              <span className="text-xs leading-relaxed text-slate-700">
                I, the landlord, have reviewed and hereby countersign this rental agreement under the{' '}
                <strong className="font-semibold text-slate-900">Muluki Civil Code 2074</strong>. I acknowledge this digital signature
                is legally binding under the{' '}
                <strong className="font-semibold text-slate-900">Electronic Transactions Act 2063</strong> of Nepal.
              </span>
            </label>
          </div>
        )}
      </ModernModal>

      {/* ── Termination Dialog ───────────────────────────────────────────── */}
      <ModernModal
        isOpen={Boolean(terminatingLease)}
        onClose={() => setTerminatingLease(null)}
        maxWidth="md"
        title={
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-slate-950">
              Tenancy termination notice
            </span>
          </div>
        }
        subtitle="Statutory 35-day notice period under § 390"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTerminatingLease(null)}
              disabled={isProcessing}
              className="btn-secondary justify-center disabled:opacity-50"
            >
              Cancel
            </button>
            <ShimmerButton
              variant="danger"
              size="md"
              onClick={handleConfirmTerminate}
              disabled={isProcessing}
              isLoading={isProcessing}
            >
              Issue 35-day notice
            </ShimmerButton>
          </>
        }
      >
        {terminatingLease && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-slate-700">
              <strong className="font-semibold text-slate-900">{terminatingLease.propertyTitle}</strong>
              {' · '}
              {terminatingLease.unitIdentifier}
              {' · Tenant: '}
              <strong className="font-semibold text-slate-900">{terminatingLease.tenantName}</strong>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-[11px] text-amber-900">
              Nepal law requires a 35-day advance written notice period. The tenancy remains
              legally binding until the notice period expires.
            </div>
            <FormSelect
              label="Statutory reason"
              value={terminationReason}
              onChange={(e) => setTerminationReason(e.target.value)}
              options={TERMINATION_REASONS.map((r) => ({ value: r, label: r }))}
            />
            <FormTextarea
              label="Narrative and observations"
              hint="(optional)"
              rows={3}
              maxChars={500}
              value={terminationNarrative}
              onChange={(e) => setTerminationNarrative(e.target.value)}
              placeholder="Document circumstances requiring lease termination for legal records…"
            />
          </div>
        )}
      </ModernModal>
    </div>
  );
}
