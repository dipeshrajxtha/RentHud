/**
 * NewDisputeModal Component — Upgraded with Watermelon UI & Aceternity Primitives
 *
 * Tenancy Dispute Resolution filing modal:
 * - Category classification with FormSelect
 * - Claim amount specification with FormInput
 * - Detailed statement of facts & evidence
 * - Platform legal mediation notice with StatusPill
 */

import React, { useState } from 'react';
import { Scale, ShieldCheck, DollarSign } from 'lucide-react';
import type { LeaseAgreement, TenancyDispute } from '@/types/tenant';
import { useAuth } from '@/features/auth/AuthContext';
import { tenantService } from '@/features/tenant/tenant.service';
import { FormInput, FormSelect, FormTextarea, ShimmerButton, StatusPill, ModernModal } from '@/components/ui';

interface NewDisputeModalProps {
  lease: LeaseAgreement | null;
  onClose: () => void;
  onCreated: (dispute: TenancyDispute) => void;
}

const CATEGORY_OPTIONS = [
  { value: 'DEPOSIT_WITHHOLDING', label: 'Security Deposit Withholding / Deduction' },
  { value: 'RENT_OVERCHARGE', label: 'Arbitrary Rent Surcharge / Electricity Multiplier' },
  { value: 'MAINTENANCE_NEGLECT', label: 'Landlord Neglect of Habitability / Essential Repairs' },
  { value: 'PREMISES_ACCESS', label: 'Privacy Violation / Unauthorized Entry Without Notice' },
  { value: 'OTHER', label: 'Other Contractual Breach' },
];

export function NewDisputeModal({
  lease,
  onClose,
  onCreated,
}: NewDisputeModalProps) {
  const { accessToken } = useAuth();
  const [category, setCategory] = useState('DEPOSIT_WITHHOLDING');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [claimAmount, setClaimAmount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!lease) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const dispute = await tenantService.createDispute(
        {
          tenancyId: lease.id,
          category,
          title,
          description,
          claimAmount,
          propertyTitle: lease.propertyTitle,
          unitIdentifier: lease.unitIdentifier,
        },
        accessToken
      );

      onCreated(dispute);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not file the dispute. Please try again.');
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
            <Scale className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold text-slate-950">
            File a tenancy dispute
          </span>
          <StatusPill variant="danger" size="sm">
            Arbitration
          </StatusPill>
        </div>
      }
      subtitle={`${lease.unitIdentifier}, ${lease.propertyTitle}`}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary justify-center">
            Cancel
          </button>
          <ShimmerButton
            type="submit"
            form="dispute-form"
            variant="danger"
            size="md"
            isLoading={isSubmitting}
          >
            File formal dispute
          </ShimmerButton>
        </>
      }
    >
          <form id="dispute-form" onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-700">
            {errorMsg && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}
            {/* Category */}
            <FormSelect
              label="Dispute Category"
              required
              options={CATEGORY_OPTIONS}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />

            {/* Title */}
            <FormInput
              label="Dispute Title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Unwarranted security deposit deduction"
            />

            {/* Disputed Claim Amount */}
            <FormInput
              label="Disputed Claim Amount (NPR)"
              type="number"
              min="0"
              step="1000"
              leftIcon={<DollarSign className="w-4 h-4 text-slate-500" />}
              value={claimAmount || ''}
              onChange={(e) => setClaimAmount(Number(e.target.value) || 0)}
              placeholder="e.g. 42000"
            />

            {/* Description */}
            <FormTextarea
              label="Statement of Facts & Evidence Summary"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State the facts clearly, citing lease clauses, dates, communication attempts, and requested remedy..."
            />

            {/* Platform Mediation Notice */}
            <div className="space-y-1 rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-[11px] text-blue-900">
              <div className="flex items-center gap-1.5 font-semibold text-blue-950">
                <ShieldCheck className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                <span>Statutory mediation under Section 389</span>
              </div>
              <p className="leading-relaxed text-blue-800">
                Filing records this claim in the platform arbitration docket. Escrow funds will remain locked until mutual resolution or an arbitrated decision is issued.
              </p>
            </div>
          </form>
    </ModernModal>
  );
}
