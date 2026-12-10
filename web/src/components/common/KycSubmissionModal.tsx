/**
 * KycSubmissionModal — Upload identity documents for KYC verification.
 *
 * Adapts required documents based on user role:
 *   Tenant:   Citizenship (front + back) + Police Report
 *   Landlord: Citizenship (front + back) + Ownership Document (+ optional Business Reg)
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  Upload,
  FileCheck2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Camera,
  FileText,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { ModernModal, ShimmerButton } from '@/components/ui';

interface KycSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentKyc: any | null;
  onSubmitted: () => void;
}

type DocField =
  | 'citizenshipFrontUrl'
  | 'citizenshipBackUrl'
  | 'policeReportUrl'
  | 'ownershipDocumentUrl'
  | 'businessRegistrationUrl';

interface DocSlot {
  key: DocField;
  label: string;
  required: boolean;
  icon: React.ElementType;
  description: string;
}

async function fileToBase64(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Optimize large phone photos (> 1.4MB) to keep total multipart JSON payloads fast and within limits
  if (file.size <= 1.4 * 1024 * 1024 || !file.type.startsWith('image/')) {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function KycSubmissionModal({
  isOpen,
  onClose,
  currentKyc,
  onSubmitted,
}: KycSubmissionModalProps) {
  const { user, accessToken } = useAuth();
  const isLandlord = user?.roles?.includes('landlord');

  const [docs, setDocs] = useState<Record<DocField, string | null>>({
    citizenshipFrontUrl: null,
    citizenshipBackUrl: null,
    policeReportUrl: null,
    ownershipDocumentUrl: null,
    businessRegistrationUrl: null,
  });

  const [previews, setPreviews] = useState<Record<DocField, string | null>>({
    citizenshipFrontUrl: null,
    citizenshipBackUrl: null,
    policeReportUrl: null,
    ownershipDocumentUrl: null,
    businessRegistrationUrl: null,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRefs = useRef<Partial<Record<DocField, HTMLInputElement | null>>>({});

  const docSlots: DocSlot[] = isLandlord
    ? [
        {
          key: 'citizenshipFrontUrl',
          label: 'Citizenship front',
          required: true,
          icon: FileText,
          description: 'Front side of your citizenship card',
        },
        {
          key: 'citizenshipBackUrl',
          label: 'Citizenship back',
          required: true,
          icon: FileText,
          description: 'Back side of your citizenship card',
        },
        {
          key: 'ownershipDocumentUrl',
          label: 'Ownership document',
          required: true,
          icon: FileCheck2,
          description: 'Property ownership deed or land revenue receipt',
        },
        {
          key: 'businessRegistrationUrl',
          label: 'Business registration',
          required: false,
          icon: FileCheck2,
          description: 'Business registration certificate (optional)',
        },
      ]
    : [
        {
          key: 'citizenshipFrontUrl',
          label: 'Citizenship front',
          required: true,
          icon: FileText,
          description: 'Front side of your citizenship card',
        },
        {
          key: 'citizenshipBackUrl',
          label: 'Citizenship back',
          required: true,
          icon: FileText,
          description: 'Back side of your citizenship card',
        },
        {
          key: 'policeReportUrl',
          label: 'Police report',
          required: true,
          icon: ShieldCheck,
          description: 'Recent police report or clearance certificate',
        },
      ];

  const handleFileSelect = useCallback(async (key: DocField, file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, or WEBP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be 10MB or smaller.');
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      setDocs((prev) => ({ ...prev, [key]: base64 }));
      setPreviews((prev) => ({ ...prev, [key]: URL.createObjectURL(file) }));
      setError(null);
    } catch {
      setError('Failed to read that file. Please try again.');
    }
  }, []);

  const handleDrop = useCallback(
    (key: DocField) => (event: React.DragEvent) => {
      event.preventDefault();
      const file = event.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        handleFileSelect(key, file);
      }
    },
    [handleFileSelect]
  );

  const handleSubmit = async () => {
    setError(null);

    for (const slot of docSlots) {
      if (slot.required && !docs[slot.key]) {
        setError(`${slot.label} is required.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/kyc/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: 'include',
        body: JSON.stringify(docs),
      });
      const payload = await res.json();
      if (!res.ok || !payload.success) {
        throw new Error(payload.error?.message || 'Failed to submit KYC');
      }
      onSubmitted();
    } catch (err: any) {
      setError(err.message || 'Failed to submit KYC documents');
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved = currentKyc?.status === 'approved';
  const isPending = currentKyc?.status === 'pending';
  const isRejected = currentKyc?.status === 'rejected';
  const rejectionReason =
    currentKyc?.rejection_reason || currentKyc?.rejectionReason || null;

  const canSubmit = !isApproved && !isPending;

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="block font-display text-lg font-bold text-slate-950">
            Identity verification
          </span>
        </div>
      }
      subtitle={
        isLandlord
          ? 'Verify your identity to list properties.'
          : 'Verify your identity to apply for rentals.'
      }
      footer={
        canSubmit ? (
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            <button type="button" onClick={onClose} className="btn-secondary justify-center">
              Cancel
            </button>
            <ShimmerButton
              type="button"
              variant="primary"
              size="md"
              onClick={handleSubmit}
              isLoading={submitting}
              loadingText="Submitting…"
              leftIcon={<Upload className="h-4 w-4" />}
            >
              Submit for verification
            </ShimmerButton>
          </div>
        ) : (
          <button type="button" onClick={onClose} className="btn-secondary justify-center">
            Close
          </button>
        )
      }
    >
      <div className="space-y-5">
        {isApproved && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">Identity verified</p>
              <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                You can now {isLandlord ? 'list properties' : 'apply for rentals'} on RentHub.
              </p>
            </div>
          </div>
        )}

        {isPending && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Documents under review</p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                Our team usually reviews submissions within 1–2 business days.
              </p>
            </div>
          </div>
        )}

        {isRejected && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-rose-900">Verification rejected</p>
              <p className="mt-0.5 text-xs leading-relaxed text-rose-800">
                {rejectionReason || 'Your documents were rejected. Re-submit clear, valid documents.'}
              </p>
            </div>
          </div>
        )}

        {canSubmit && (
          <>
            <p className="text-xs leading-relaxed text-slate-600">
              Upload clear photos of each document. Images should be legible and unobstructed.
              Fields marked with an asterisk are required.
            </p>

            <div className="grid gap-4">
              {docSlots.map((slot) => {
                const Icon = slot.icon;
                const preview = previews[slot.key];

                return (
                  <div key={slot.key}>
                    <div className="mb-2 flex items-center gap-2">
                      <Icon className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      <span className="text-sm font-semibold text-slate-800">{slot.label}</span>
                      {slot.required && (
                        <span className="text-rose-600" aria-label="required">
                          *
                        </span>
                      )}
                    </div>

                    {preview ? (
                      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                        <img
                          src={preview}
                          alt={`${slot.label} preview`}
                          className="h-40 w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-3 py-2">
                          <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Uploaded
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setDocs((prev) => ({ ...prev, [slot.key]: null }));
                              setPreviews((prev) => ({ ...prev, [slot.key]: null }));
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                            aria-label={`Remove ${slot.label}`}
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current[slot.key]?.click()}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={handleDrop(slot.key)}
                        className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                          <Camera className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-medium text-slate-700">
                          {slot.description}
                        </span>
                        <span className="text-xs text-slate-500">
                          Choose a file, or drag and drop an image
                        </span>
                      </button>
                    )}

                    <input
                      ref={(element) => {
                        fileInputRefs.current[slot.key] = element;
                      }}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) handleFileSelect(slot.key, file);
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                <p className="text-xs font-medium leading-relaxed text-rose-800">{error}</p>
              </div>
            )}
          </>
        )}
      </div>
    </ModernModal>
  );
}
