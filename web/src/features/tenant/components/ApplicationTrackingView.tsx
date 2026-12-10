/**
 * ApplicationTrackingView Component — Clean Light Pipeline Stepper
 *
 * Visual application lifecycle tracker featuring:
 * - 5-stage progress pipeline (Submitted -> Review -> Verification -> Lease Offer -> Active Tenancy)
 * - Clear step nodes & progress fill in clean light mode
 * - Direct transition to digital lease execution
 * - Clean status pills & cancellation support
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  FileText,
  CheckCircle,
  Building,
  ArrowRight,
  Trash2,
  Home,
  Clock,
} from 'lucide-react';
import type { RentalApplication, LeaseAgreement } from '@/types/tenant';
import { useAuth } from '@/features/auth/AuthContext';
import { tenantService } from '@/features/tenant/tenant.service';
import { ModernModal } from '@/components/ui';

interface ApplicationTrackingViewProps {
  applications: RentalApplication[];
  leases?: LeaseAgreement[];
  activeLease?: LeaseAgreement | null;
  onRefresh: () => void;
  onOpenLeaseModal: (lease?: LeaseAgreement) => void;
  onNavigateToResidentHub?: () => void;
  onBrowseMore: () => void;
}

export function ApplicationTrackingView({
  applications,
  leases = [],
  activeLease = null,
  onRefresh,
  onOpenLeaseModal,
  onNavigateToResidentHub,
  onBrowseMore,
}: ApplicationTrackingViewProps) {
  const { accessToken } = useAuth();
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [pendingCancelId, setPendingCancelId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const pendingCancelApp = applications.find((app) => app.id === pendingCancelId) ?? null;

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    setCancelError(null);
    try {
      await tenantService.cancelApplication(id, accessToken);
      setPendingCancelId(null);
      onRefresh();
    } catch (err: any) {
      setCancelError(err?.message || 'Failed to cancel application.');
    } finally {
      setCancellingId(null);
    }
  };

  const STEPS = [
    { label: 'Submitted', desc: 'Application received' },
    { label: 'Landlord Review', desc: 'Screening credentials' },
    { label: 'Verification', desc: 'Background & employment check' },
    { label: 'Lease Offer', desc: 'Agreement generated' },
    { label: 'Active Tenancy', desc: 'Signed by both parties' },
  ];

  function getAssociatedLease(app: RentalApplication): LeaseAgreement | null {
    // Only approved applications can ever map to a generated lease agreement.
    // Pending, rejected, or cancelled applications must never inherit an active or prior lease.
    if (app.status !== 'approved') {
      return null;
    }
    const found = leases.find((l) => l.rentalRequestId === app.id);
    if (found) return found;
    if (activeLease && activeLease.rentalRequestId === app.id) {
      return activeLease;
    }
    return null;
  }

  function getStepIndex(app: RentalApplication, lease: LeaseAgreement | null): number {
    if (app.status === 'rejected' || app.status === 'cancelled') {
      return 0;
    }
    if (lease && (lease.status === 'active' || lease.status === 'completed' || lease.status === 'terminated_early')) {
      return 4; // Step 5: Tenancy executed / concluded
    }
    // Both parties signed but status may not have refreshed yet
    if (lease && lease.tenantSignedAt && lease.landlordSignedAt) {
      return 4;
    }
    if (app.status === 'approved') {
      return 3; // Step 4: Lease Offer complete
    }
    return 1;
  }

  if (applications.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-12 text-center max-w-lg mx-auto space-y-4">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto bg-blue-50 text-blue-600 border border-blue-100">
          <FileText className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-bold text-slate-900">No Applications Yet</h3>
        <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
          When you submit rental applications for available units in Kathmandu Valley, you can track
          their verification and approval progress here.
        </p>
        <button
          onClick={onBrowseMore}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors mx-auto"
        >
          Explore Rental Listings
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            Five-Stage Approval Pipeline
          </span>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Rental applications &amp; offers
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Follow landlord verification stages and proceed directly to compulsory digital lease execution.
          </p>
        </div>
        <span className="self-start rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs font-semibold text-[#0B1B2B] sm:self-auto">
          {applications.length} Active {applications.length === 1 ? 'File' : 'Files'}
        </span>
      </div>

      <div className="grid gap-6">
        {applications.map((app) => {
          const associatedLease = getAssociatedLease(app);
          const activeIndex = getStepIndex(app, associatedLease);
          const isCancelled = app.status === 'cancelled';
          const isRejected = app.status === 'rejected';
          const isApproved = app.status === 'approved';
          const isLeaseActive = associatedLease?.status === 'active';
          const isLeaseEnded =
            associatedLease?.status === 'completed' ||
            associatedLease?.status === 'terminated_early';
          const isTenantSigned = Boolean(associatedLease?.tenantSignedAt);
          const isLandlordSigned = Boolean(associatedLease?.landlordSignedAt);
          const isAwaitingLandlord =
            isApproved && !isLeaseActive && !isLeaseEnded && isTenantSigned && !isLandlordSigned;
          const isNeedsTenantSign =
            isApproved && !isLeaseActive && !isLeaseEnded && !isTenantSigned;

          return (
            <motion.div
              key={app.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition-all ${
                isLeaseActive
                  ? 'border-emerald-300 ring-1 ring-emerald-200/60'
                  : 'border-slate-200/90'
              }`}
            >
              {/* Header */}
              <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                      isLeaseActive
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : 'bg-blue-50 text-blue-600 border-blue-100'
                    }`}
                  >
                    {isLeaseActive ? <Home className="w-6 h-6" /> : <Building className="w-6 h-6" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-mono text-xs text-blue-600 font-semibold">ID: {app.id}</span>
                      {isLeaseActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          ACTIVE TENANCY
                        </span>
                      ) : isLeaseEnded ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                          {associatedLease?.status === 'terminated_early' ? 'TERMINATED EARLY' : 'COMPLETED'}
                        </span>
                      ) : isAwaitingLandlord ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          Awaiting Landlord Signature
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            isApproved
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : isCancelled || isRejected
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {app.status.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">
                      {app.property?.title ?? 'Rental Property'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {app.unit?.unitIdentifier ?? 'Unit'} · {app.property?.address ?? ''}
                      {app.property?.city ? `, ${app.property.city}` : ''}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="text-base font-extrabold text-slate-900">
                    NPR {app.unit?.monthlyRent != null ? app.unit.monthlyRent.toLocaleString() : 'N/A'}
                    <span className="text-xs font-normal text-slate-500"> / mo</span>
                  </div>
                  <span className="text-xs text-slate-500">
                    Proposed Move-in: {app.proposedMoveIn || 'N/A'}
                  </span>
                </div>
              </div>

              {/* Visual Pipeline Stepper */}
              {!isCancelled && !isRejected && (
                <div className="p-5 sm:p-6 bg-slate-50/60 border-b border-slate-100">
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Application Lifecycle Progress
                    </span>
                    {isLeaseActive && (
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Signed by both parties &bull; Active Tenancy
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    {/* Progress track connecting line */}
                    <div className="absolute top-4 left-[10%] right-[10%] h-0.5 bg-slate-200 -z-0" />
                    <div
                      className={`absolute top-4 left-[10%] h-0.5 transition-all duration-500 -z-0 ${
                        isLeaseActive ? 'bg-emerald-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${(Math.min(activeIndex, 4) / 4) * 80}%` }}
                    />
                    <div className="grid grid-cols-5 gap-2 relative z-10">
                      {STEPS.map((step, idx) => {
                        const isCompleted = idx <= activeIndex;
                        const isCurrent = idx === activeIndex;

                        return (
                          <div key={step.label} className="text-center relative">
                            <div
                              className={`w-8 h-8 rounded-full mx-auto flex items-center justify-center text-xs font-bold mb-2 transition-all ${
                                isCompleted
                                  ? isLeaseActive && idx === 4
                                    ? 'bg-emerald-600 text-white shadow-xs ring-4 ring-emerald-100'
                                    : 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-slate-200 text-slate-500'
                              } ${isCurrent && !isLeaseActive ? 'ring-4 ring-blue-100' : ''}`}
                            >
                              {isCompleted ? <CheckCircle className="w-4 h-4" /> : idx + 1}
                            </div>
                            <p
                              className={`text-xs font-bold leading-tight line-clamp-1 ${
                                isCurrent
                                  ? isLeaseActive ? 'text-emerald-700' : 'text-blue-600'
                                  : isCompleted
                                  ? 'text-slate-900'
                                  : 'text-slate-500'
                              }`}
                            >
                              {step.label}
                            </p>
                            <span className="text-[11px] hidden sm:block mt-0.5 text-slate-500">
                              {step.desc}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Actions & Details */}
              <div className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="text-slate-500">
                  <span>
                    Landlord: <strong className="text-slate-900 font-medium">{app.landlord?.name ?? 'Property Owner'}</strong>
                  </span>
                  <span className="mx-2 text-slate-300">•</span>
                  <span>
                    Submitted on {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : 'Recently'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  {app.status === 'pending' && (
                    <button
                      type="button"
                      disabled={cancellingId === app.id}
                      onClick={() => setPendingCancelId(app.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold text-rose-700 transition-colors hover:bg-rose-50 hover:text-rose-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{cancellingId === app.id ? 'Cancelling…' : 'Cancel application'}</span>
                    </button>
                  )}

                  {isLeaseActive ? (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => onOpenLeaseModal(associatedLease ?? undefined)}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Lease</span>
                      </button>
                      <button
                        type="button"
                        onClick={onNavigateToResidentHub ?? (() => onOpenLeaseModal(associatedLease ?? undefined))}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs transition-colors"
                      >
                        <Home className="w-3.5 h-3.5" />
                        <span>Open Resident Hub</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : isLeaseEnded ? (
                    <button
                      type="button"
                      onClick={() => onOpenLeaseModal(associatedLease ?? undefined)}
                      className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {associatedLease?.status === 'terminated_early'
                          ? 'View Terminated Lease'
                          : 'View Completed Lease'}
                      </span>
                    </button>
                  ) : isAwaitingLandlord ? (
                    <button
                      type="button"
                      onClick={() => onOpenLeaseModal(associatedLease ?? undefined)}
                      className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold shadow-xs transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Tenant Signed &bull; View Agreement</span>
                    </button>
                  ) : isNeedsTenantSign ? (
                    <button
                      type="button"
                      onClick={() => onOpenLeaseModal(associatedLease ?? undefined)}
                      className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-xs transition-colors"
                    >
                      <span>
                        {isLandlordSigned
                          ? 'Review & Sign Lease Agreement'
                          : 'View Draft Lease (Awaiting Landlord)'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <ModernModal
        isOpen={Boolean(pendingCancelApp)}
        onClose={() => setPendingCancelId(null)}
        title="Cancel this application?"
        subtitle="This withdraws your rental application from the landlord. You can apply again later while the home is still available."
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingCancelId(null)}
              disabled={Boolean(cancellingId)}
              className="btn-secondary justify-center disabled:opacity-50"
            >
              Keep application
            </button>
            <button
              type="button"
              onClick={() => pendingCancelApp && handleCancel(pendingCancelApp.id)}
              disabled={Boolean(cancellingId)}
              className="btn-danger justify-center disabled:opacity-50"
            >
              {cancellingId ? 'Cancelling…' : 'Cancel application'}
            </button>
          </>
        }
      >
        {pendingCancelApp && (
          <div className="space-y-3">
            {cancelError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {cancelError}
              </div>
            )}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-start gap-3">
                <Building className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">{pendingCancelApp.property?.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Unit {pendingCancelApp.unit?.unitIdentifier ?? '—'} ·{' '}
                    {pendingCancelApp.createdAt
                      ? `Submitted ${new Date(pendingCancelApp.createdAt).toLocaleDateString()}`
                      : 'Submitted recently'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </ModernModal>
    </div>
  );
}
