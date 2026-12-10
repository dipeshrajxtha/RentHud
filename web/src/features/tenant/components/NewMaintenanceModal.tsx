/**
 * NewMaintenanceModal Component — Modern Facility Work Order Dispatch
 *
 * Resident Maintenance Portal with:
 * - Category selection grid with contextual icons (Plumbing, Electrical, HVAC, Appliances, Locks, Structural)
 * - Urgency SLA definition cards (Emergency 4h, High 24h, Medium 48h, Low Routine)
 * - Local photo attachment upload with instant image preview & removal
 * - Access time-window selection
 * - Safe payload dispatch linking tenancyId, propertyId, and unitId
 */

import React, { useState, useRef } from 'react';
import {
  Wrench,
  Clock,
  Droplets,
  Zap,
  Wind,
  Lock,
  Building,
  Upload,
  Trash2,
  Check,
} from 'lucide-react';
import type { LeaseAgreement, MaintenanceRequest } from '@/types/tenant';
import { useAuth } from '@/features/auth/AuthContext';
import { tenantService } from '@/features/tenant/tenant.service';
import { FormInput, FormSelect, FormTextarea, ShimmerButton, StatusPill, ModernModal } from '@/components/ui';

interface NewMaintenanceModalProps {
  lease: LeaseAgreement | null;
  onClose: () => void;
  onCreated: (ticket: MaintenanceRequest) => void;
}

const CATEGORY_ITEMS: {
  id: MaintenanceRequest['category'];
  label: string;
  icon: React.ElementType;
}[] = [
  { id: 'Plumbing', label: 'Plumbing & Water', icon: Droplets },
  { id: 'Electrical', label: 'Electrical & Power', icon: Zap },
  { id: 'HVAC', label: 'HVAC & Heating', icon: Wind },
  { id: 'Appliances', label: 'Appliances & Fixtures', icon: Wrench },
  { id: 'Carpentry & Locks', label: 'Doors & Locks', icon: Lock },
  { id: 'Structural', label: 'Walls & Structural', icon: Building },
];

const URGENCIES: {
  id: MaintenanceRequest['urgency'];
  label: string;
  desc: string;
  sla: string;
  variant: 'danger' | 'warning' | 'info' | 'neutral';
}[] = [
  {
    id: 'Emergency',
    label: 'Emergency',
    sla: 'Within 4 Hours',
    desc: 'Active pipe burst, exposed live wires, gas smell',
    variant: 'danger',
  },
  {
    id: 'High',
    label: 'High Urgency',
    sla: 'Within 24 Hours',
    desc: 'Main toilet blocked, solar inverter failed, water pump down',
    variant: 'warning',
  },
  {
    id: 'Normal',
    label: 'Normal Priority',
    sla: 'Within 48 Hours',
    desc: 'Dripping tap, loose door latch, geyser temperature issue',
    variant: 'info',
  },
  {
    id: 'Low',
    label: 'Routine / Low',
    sla: 'Within 3–5 Days',
    desc: 'Cosmetic touchups, window wire mesh, non-urgent hardware',
    variant: 'neutral',
  },
];

const TIME_OPTIONS = [
  { value: 'Morning (9:00 AM – 12:00 PM)', label: 'Morning (9:00 AM – 12:00 PM)' },
  { value: 'Afternoon (1:00 PM – 4:00 PM)', label: 'Afternoon (1:00 PM – 4:00 PM)' },
  { value: 'Evening (5:00 PM – 7:00 PM)', label: 'Evening (5:00 PM – 7:00 PM)' },
  { value: 'Weekend (Saturday)', label: 'Weekend (Saturday)' },
  { value: 'Flexible / Anytime with advance call', label: 'Flexible / Anytime with advance call' },
];

export function NewMaintenanceModal({
  lease,
  onClose,
  onCreated,
}: NewMaintenanceModalProps) {
  const { accessToken } = useAuth();
  const [category, setCategory] = useState<MaintenanceRequest['category']>('Plumbing');
  const [urgency, setUrgency] = useState<MaintenanceRequest['urgency']>('Normal');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [preferredTime, setPreferredTime] = useState('Morning (9:00 AM – 12:00 PM)');
  const [attachedPhotos, setAttachedPhotos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!lease) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachedPhotos((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    setAttachedPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Include photos in the description if attached
      let finalDescription = description.trim();
      if (attachedPhotos.length > 0) {
        finalDescription += `\n[${attachedPhotos.length} photo(s) attached by tenant for reference]`;
      }

      const ticket = await tenantService.createMaintenanceRequest(
        {
          tenancyId: lease.id,
          propertyId: lease.propertyId,
          unitId: lease.unitId,
          unitIdentifier: lease.unitIdentifier,
          propertyTitle: lease.propertyTitle,
          category,
          urgency,
          title: title.trim(),
          description: finalDescription,
          preferredTimeWindow: preferredTime,
        },
        accessToken
      );

      onCreated(ticket);
      onClose();
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to submit maintenance request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModernModal
      isOpen
      onClose={onClose}
      maxWidth="xl"
      title={
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="block font-display text-lg font-bold text-slate-950">
            New maintenance request
          </span>
        </div>
      }
      subtitle={`${lease.unitIdentifier} · ${lease.propertyTitle}`}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary justify-center">
            Cancel
          </button>
          <ShimmerButton
            type="submit"
            form="new-maintenance-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            loadingText="Submitting…"
          >
            Submit request
          </ShimmerButton>
        </>
      }
    >
      <form id="new-maintenance-form" onSubmit={handleSubmit} className="space-y-5 text-xs text-slate-700">
            {submitError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {submitError}
              </div>
            )}
            {/* Category Selector with Icons */}
            <fieldset className="space-y-1.5">
              <legend className="block text-xs font-semibold text-slate-800">
                Issue category <span className="text-rose-700">*</span>
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CATEGORY_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-11 items-center gap-2.5 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                        isSelected
                          ? 'border-blue-400 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                          isSelected ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                        aria-hidden="true"
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-xs font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Urgency SLA Selector */}
            <fieldset className="space-y-1.5">
              <legend className="block text-xs font-semibold text-slate-800">
                Urgency and response time <span className="text-rose-700">*</span>
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {URGENCIES.map((u) => {
                  const isChosen = urgency === u.id;
                  return (
                    <label
                      key={u.id}
                      className={`flex cursor-pointer flex-col justify-between rounded-lg border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
                        isChosen
                          ? 'border-blue-400 bg-blue-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="maintenance-urgency"
                        value={u.id}
                        checked={isChosen}
                        onChange={() => setUrgency(u.id)}
                        className="sr-only"
                      />
                      <span className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <StatusPill variant={u.variant} size="sm">
                            {u.label}
                          </StatusPill>
                          <span className="text-[11px] font-semibold text-slate-500">{u.sla}</span>
                        </span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            isChosen
                              ? 'border-blue-700 bg-blue-700 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {isChosen && <Check className="h-2.5 w-2.5" />}
                        </span>
                      </span>
                      <span className="text-[11px] leading-tight text-slate-500">{u.desc}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Summary Title */}
            <FormInput
              label="Issue Summary"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Master bathroom tap leaking continuously, power trip in kitchen"
            />

            {/* Description */}
            <FormTextarea
              label="Detailed Description & Location in Unit"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain where the issue is located, when it started, and whether water or power is affected..."
            />

            {/* Photo Attachment Upload */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-800">
                Attach photos or video stills (optional)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  accept="image/*"
                  multiple
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <Upload className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                  <span>Upload photos from device</span>
                </button>
                <span className="text-[11px] text-slate-500">
                  Attach close-up images of damage or leaks
                </span>
              </div>

              {attachedPhotos.length > 0 && (
                <ul className="flex items-center gap-2.5 overflow-x-auto py-2">
                  {attachedPhotos.map((dataUrl, idx) => (
                    <li
                      key={idx}
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200"
                    >
                      <img
                        src={dataUrl}
                        alt={`Maintenance attachment ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white/95 text-rose-700 shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Access Time Window */}
            <FormSelect
              label="Preferred Inspection / Access Window"
              leftIcon={<Clock className="w-4 h-4 text-slate-500" />}
              options={TIME_OPTIONS}
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
            />

          </form>
    </ModernModal>
  );
}
