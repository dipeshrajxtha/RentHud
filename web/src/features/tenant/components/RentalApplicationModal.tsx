/**
 * RentalApplicationModal Component — Upgraded with Modern UI Primitives
 *
 * Smooth application submission with:
 * - Selected unit summary & financial breakdown
 * - Move-in calendar selection & personalized message
 * - ShimmerButton action and StatusPill indicators
 * - Legal non-binding trust notice
 */

import React, { useState, useEffect } from 'react';
import { Calendar, MessageSquare, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { PropertyListing, UnitDetail, RentalApplication } from '@/types/tenant';
import { tenantService } from '@/features/tenant/tenant.service';
import { FormInput, FormSelect, FormTextarea, ShimmerButton, StatusPill, ModernModal } from '@/components/ui';

interface RentalApplicationModalProps {
  property: PropertyListing | null;
  selectedUnit: UnitDetail | null;
  accessToken?: string | null;
  onClose: () => void;
  onApplicationSubmitted: (app: RentalApplication) => void;
}

export function RentalApplicationModal({
  property,
  selectedUnit,
  accessToken,
  onClose,
  onApplicationSubmitted,
}: RentalApplicationModalProps) {
  const [activeUnit, setActiveUnit] = useState<UnitDetail | null>(selectedUnit);
  const [proposedMoveIn, setProposedMoveIn] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [message, setMessage] = useState<string>(
    'Hello, I am interested in leasing this unit. I am a working professional seeking a peaceful home. I look forward to your review.'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<RentalApplication | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setActiveUnit(selectedUnit);
    setSubmittedApp(null);
    setErrorMsg(null);
  }, [selectedUnit]);

  if (!property || !selectedUnit || !activeUnit) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const app = await tenantService.submitApplication(
        {
          unitId: activeUnit.id,
          propertyId: property.id,
          proposedMoveIn,
          message,
          propertyTitle: property.title,
          propertyAddress: property.address,
          propertyCity: property.city,
          unitIdentifier: activeUnit.unitIdentifier,
          monthlyRent: activeUnit.monthlyRent,
          securityDeposit: activeUnit.securityDeposit,
          landlordName: property.landlord.name,
        },
        accessToken
      );

      setSubmittedApp(app);
      onApplicationSubmitted(app);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit application');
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
          <span className="font-display text-lg font-bold text-slate-950">Rental application</span>
          <StatusPill variant="info" size="sm">
            Pre-lease
          </StatusPill>
        </div>
      }
      subtitle="Apply for a verified tenancy agreement."
      footer={
        submittedApp ? (
          <ShimmerButton variant="primary" size="md" onClick={onClose} className="w-full justify-center">
            Track in applications
          </ShimmerButton>
        ) : (
          <>
            <button type="button" onClick={onClose} className="btn-secondary justify-center">
              Cancel
            </button>
            <ShimmerButton
              type="submit"
              form="rental-application-form"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
            >
              Submit application
            </ShimmerButton>
          </>
        )
      }
    >
          {/* Form or Success State */}
          {submittedApp ? (
            <div className="py-4 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-950">Application submitted</h3>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-600">
                Your application for <strong className="font-semibold text-slate-900">{activeUnit.unitIdentifier}</strong> at{' '}
                {property.title} has been forwarded to {property.landlord.name}.
              </p>

              <div className="my-4 space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-left text-xs">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Application ID:</span>
                  <span className="truncate font-mono font-semibold text-blue-700">{submittedApp.id}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Target move-in:</span>
                  <span className="font-semibold text-slate-800">{submittedApp.proposedMoveIn}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Monthly rent:</span>
                  <span className="font-mono font-semibold text-slate-900">
                    NPR {activeUnit.monthlyRent.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <form id="rental-application-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
              {errorMsg && (
                <div role="alert" className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold">Cannot submit rental application</p>
                    <p className="leading-relaxed text-amber-800">{errorMsg}</p>
                  </div>
                </div>
              )}

              {/* Property & Unit Card */}
              <div className="p-4 rounded-2xl space-y-3 bg-slate-50/80 border border-slate-200/90">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 line-clamp-1 font-display">{property.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {property.address}, {property.city}
                    </p>
                  </div>
                  <StatusPill variant="success" size="sm">Available</StatusPill>
                </div>

                {/* Unit Switcher if multiple available */}
                <FormSelect
                  label="Select Available Unit"
                  options={property.units.map((u: UnitDetail) => ({
                    value: u.id,
                    label: `${u.unitIdentifier} — Floor ${u.floorNumber} (${u.bedrooms} BHK) — NPR ${u.monthlyRent.toLocaleString()}/mo`,
                    disabled: u.availabilityStatus !== 'AVAILABLE',
                  }))}
                  value={activeUnit.id}
                  onChange={(e) => {
                    const u = property.units.find((unit: UnitDetail) => unit.id === e.target.value);
                    if (u) setActiveUnit(u);
                  }}
                />

                {/* Financial Summary */}
                <div className="pt-2.5 flex items-center justify-between text-xs border-t border-slate-200/80">
                  <div>
                    <span className="block text-slate-500">Agreed Rent:</span>
                    <strong className="text-slate-900 font-mono text-sm">
                      NPR {activeUnit.monthlyRent.toLocaleString()}
                    </strong>{' '}
                    <span className="text-slate-500">/ mo</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-slate-500">Security Deposit:</span>
                    <strong className="text-slate-900 font-mono text-sm">
                      NPR {activeUnit.securityDeposit.toLocaleString()}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Move-in Date Picker */}
              <FormInput
                label="Proposed Move-in Date"
                type="date"
                required
                leftIcon={<Calendar className="w-4 h-4 text-blue-600" />}
                value={proposedMoveIn}
                onChange={(e) => setProposedMoveIn(e.target.value)}
              />

              {/* Message to Landlord */}
              <FormTextarea
                label="Introduction to Landlord"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details about yourself, employment, household size..."
                leftIcon={<MessageSquare className="w-4 h-4 text-blue-600" />}
              />

              {/* Notice */}
              <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-[11px] text-blue-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                <span className="leading-relaxed">
                  Submitting this application does not bind you to financial payment until the landlord
                  approves and both parties sign the digital lease agreement.
                </span>
              </div>
            </form>
          )}
    </ModernModal>
  );
}
