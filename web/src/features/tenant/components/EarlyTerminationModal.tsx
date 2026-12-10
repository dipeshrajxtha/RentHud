/**
 * EarlyTerminationModal Component — Clean Light Mode Notice Modal
 *
 * Early Lease Termination workflow:
 * - Legal 35-day notice period calculation
 * - Reason categorization & narrative handover statement
 * - Deposit reconciliation warning
 * - Confirmation & status transition
 */

import React, { useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { LeaseAgreement } from '@/types/tenant';
import { useAuth } from '@/features/auth/AuthContext';
import { tenantService } from '@/features/tenant/tenant.service';
import { FormInput, FormSelect, FormTextarea, ShimmerButton, StatusPill, ModernModal } from '@/components/ui';

interface EarlyTerminationModalProps {
  lease: LeaseAgreement | null;
  onClose: () => void;
  onTerminated: (updated: LeaseAgreement) => void;
}

const REASON_CODES = [
  { code: 'JOB_RELOCATION', label: 'Job Relocation / City Transfer' },
  { code: 'FINANCIAL_HARDSHIP', label: 'Financial Hardship / Budget Constraints' },
  { code: 'HEALTH_EMERGENCY', label: 'Medical or Family Emergency' },
  { code: 'LANDLORD_DEFAULT', label: 'Unresolved Maintenance / Quiet Enjoyment Breach' },
  { code: 'MUTUAL_AGREEMENT', label: 'Mutual Agreement with Landlord' },
  { code: 'OTHER', label: 'Other Personal Reasons' },
];

export function EarlyTerminationModal({
  lease,
  onClose,
  onTerminated,
}: EarlyTerminationModalProps) {
  const { accessToken } = useAuth();
  const [reasonCode, setReasonCode] = useState('JOB_RELOCATION');
  const [narrative, setNarrative] = useState(
    'Due to an unforeseen personal relocation, I am providing formal early termination notice in accordance with the tenancy agreement covenants.'
  );
  const [targetMoveOut, setTargetMoveOut] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 35);
    return d.toISOString().split('T')[0];
  });
  const [acknowledged, setAcknowledged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!lease) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !acknowledged) return;
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const updated = await tenantService.terminateLease(lease.id, reasonCode, narrative, accessToken);
      setSuccess(true);
      onTerminated(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not submit the termination request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModernModal
      isOpen
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold text-slate-950">
            Early lease termination
          </span>
          <StatusPill variant="danger" size="sm">
            Critical
          </StatusPill>
        </div>
      }
      subtitle={`${lease.unitIdentifier}, ${lease.propertyTitle}`}
      footer={
        success ? (
          <ShimmerButton variant="primary" size="md" onClick={onClose} className="w-full justify-center">
            Return to Resident Hub
          </ShimmerButton>
        ) : (
          <>
            <button type="button" onClick={onClose} className="btn-secondary justify-center">
              Cancel
            </button>
            <ShimmerButton
              type="submit"
              form="termination-form"
              variant="danger"
              size="md"
              disabled={!acknowledged}
              isLoading={isSubmitting}
            >
              Confirm early termination
            </ShimmerButton>
          </>
        )
      }
    >
          {success ? (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50">
                <CheckCircle2 className="h-8 w-8 text-emerald-700" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-950">Termination recorded</h3>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-600">
                Your formal early termination request has been registered in the platform audit log.
                Your landlord ({lease.landlordName}) has been formally notified for key handover and
                security deposit settlement.
              </p>
            </div>
          ) : (
            <form id="termination-form" onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-700">
              {errorMsg && (
                <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  {errorMsg}
                </div>
              )}
              {/* Summary Card */}
              <div className="p-4 rounded-2xl space-y-2 bg-slate-50 border border-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-500">Premises:</span>
                  <strong className="text-slate-900 font-semibold font-display">
                    {lease.unitIdentifier}, {lease.propertyTitle}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Monthly Rent:</span>
                  <span className="text-slate-900 font-display">
                    NPR {lease.agreedMonthlyRent.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Deposit on Hold:</span>
                  <span className="text-slate-900 font-display">
                    NPR {lease.agreedDeposit.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Reason Selector */}
              <FormSelect
                label="Primary Reason for Early Termination"
                required
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                options={REASON_CODES.map((r) => ({ value: r.code, label: r.label }))}
              />

              {/* Target Move Out */}
              <FormInput
                label="Proposed Vacancy / Handover Date"
                type="date"
                required
                leftIcon={<Calendar className="w-4 h-4 text-blue-600" />}
                value={targetMoveOut}
                onChange={(e) => setTargetMoveOut(e.target.value)}
              />

              {/* Narrative */}
              <FormTextarea
                label="Narrative & Handover Statement"
                rows={3}
                value={narrative}
                onChange={(e) => setNarrative(e.target.value)}
                placeholder="Explain any details regarding premises handover and outstanding utilities..."
                maxChars={400}
              />

              {/* Warning Notice */}
              <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-[11px] text-amber-900">
                <div className="flex items-center gap-1.5 font-semibold text-amber-950">
                  <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" /> Notice period and deposit handover
                </div>
                <p>
                  Per the Tenancy Agreement, standard notice is 35 days. Outstanding electricity, water,
                  and waste bills will be reconciled against the security deposit during the move-out inspection.
                </p>
              </div>

              {/* Confirmation checkbox */}
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 transition-colors hover:bg-slate-50 focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2">
                <span className="relative mt-0.5 block h-5 w-5 shrink-0">
                  <input
                    type="checkbox"
                    checked={acknowledged}
                    onChange={(e) => setAcknowledged(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="flex h-5 w-5 items-center justify-center rounded border-2 border-slate-300 transition-colors peer-checked:border-rose-600 peer-checked:bg-rose-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-2">
                    {acknowledged && (
                      <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                </span>
                <span className="text-xs leading-relaxed text-slate-700">
                  I understand that submitting this request updates my tenancy status to{' '}
                  <strong className="font-semibold text-rose-700">terminated early</strong> and begins the legal handover procedure.
                </span>
              </label>

              {/* Actions */}
            </form>
          )}
    </ModernModal>
  );
}
