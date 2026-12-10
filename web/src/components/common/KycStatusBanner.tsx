/**
 * KycStatusBanner — inline verification status indicator.
 * Shown when the account is unverified, pending review, or rejected.
 */

import { AlertTriangle, Clock, ShieldAlert } from 'lucide-react';

interface KycStatusBannerProps {
  kycStatus: 'none' | 'pending' | 'approved' | 'rejected';
  rejectionReason?: string | null;
  onStartKyc: () => void;
  isLandlord?: boolean;
}

export function KycStatusBanner({
  kycStatus,
  rejectionReason,
  onStartKyc,
  isLandlord,
}: KycStatusBannerProps) {
  if (kycStatus === 'approved') return null;

  const action = isLandlord ? 'list properties' : 'apply for rentals';

  if (kycStatus === 'pending') {
    return (
      <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-amber-900">Identity verification under review</p>
          <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
            Your documents are with the trust and safety team. You can {action} once approved.
          </p>
        </div>
      </div>
    );
  }

  if (kycStatus === 'rejected') {
    return (
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center">
        <AlertTriangle className="h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-rose-900">Verification was not approved</p>
          <p className="mt-0.5 text-xs leading-relaxed text-rose-800">
            {rejectionReason || 'Re-submit clear, valid documents to continue.'}
          </p>
        </div>
        <button type="button" onClick={onStartKyc} className="btn-secondary shrink-0 self-start sm:self-auto">
          Re-submit documents
        </button>
      </div>
    );
  }

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center">
      <ShieldAlert className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-blue-900">Identity verification required</p>
        <p className="mt-0.5 text-xs leading-relaxed text-blue-800">
          Complete KYC to {action}. You will need your citizenship certificate and supporting
          documents.
        </p>
      </div>
      <button type="button" onClick={onStartKyc} className="btn-primary shrink-0 self-start sm:self-auto">
        Verify identity
      </button>
    </div>
  );
}
