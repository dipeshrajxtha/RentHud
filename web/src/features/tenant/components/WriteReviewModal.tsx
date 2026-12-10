/**
 * WriteReviewModal Component — Airbnb & Zillow Grade Verified Review Flow
 *
 * Allows verified tenants with active or completed leases to submit
 * multi-dimensional feedback with:
 * - 5-star interactive rating for Overall, Cleanliness, Communication
 * - Pre-configured utility & amenity tag toggles
 * - Free-form detailed written commentary
 * - Instant validation and submission feedback
 */

import { useState } from 'react';
import {
  Star,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { tenantService } from '../tenant.service';
import type { PropertyReview, CreateReviewInput } from '@/types/tenant';
import { ModernModal, ShimmerButton } from '@/components/ui';

interface WriteReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  propertyTitle: string;
  tenancyId: string;
  accessToken: string | null;
  onSuccess: (review: PropertyReview) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor — Significant issues',
  2: 'Fair — Needs improvement',
  3: 'Good — Met expectations',
  4: 'Very Good — Highly satisfied',
  5: 'Exceptional — Exceeded expectations',
};

const QUICK_TAGS = [
  '24/7 Treated Water Accurate',
  'Reliable Solar / Power Backup',
  'Prompt Maintenance Repairs',
  'Quiet & Respectful Neighborhood',
  'Transparent Utility Billing',
  'Accurate Listing Photos',
  'Peaceful & Safe Building',
  'Smooth Deposit Settlement',
];

export function WriteReviewModal({
  isOpen,
  onClose,
  propertyId,
  propertyTitle,
  tenancyId,
  accessToken,
  onSuccess,
}: WriteReviewModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const [cleanlinessRating, setCleanlinessRating] = useState<number>(5);
  const [hoverCleanliness, setHoverCleanliness] = useState<number | null>(null);

  const [communicationRating, setCommunicationRating] = useState<number>(5);
  const [hoverCommunication, setHoverCommunication] = useState<number | null>(null);

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [reviewText, setReviewText] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (rating < 1 || rating > 5) {
      setError('Please select an overall rating between 1 and 5 stars');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateReviewInput = {
        tenancy_id: tenancyId,
        rating,
        cleanliness_rating: cleanlinessRating,
        communication_rating: communicationRating,
        review_text: reviewText.trim() || null,
        amenities_feedback: selectedTags.length > 0 ? selectedTags.join(', ') : null,
      };

      const result = await tenantService.createPropertyReview(propertyId, payload, accessToken);
      setIsSuccess(true);
      setTimeout(() => {
        onSuccess(result);
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit your review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <Star className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold text-slate-950">
            Verified resident review
          </span>
        </div>
      }
      subtitle={propertyTitle}
      footer={
        isSuccess ? (
          <ShimmerButton variant="primary" size="md" onClick={onClose}>
            Done
          </ShimmerButton>
        ) : (
          <>
            <button type="button" onClick={onClose} disabled={isSubmitting} className="btn-secondary justify-center">
              Cancel
            </button>
            <ShimmerButton
              type="submit"
              form="review-form"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              loadingText="Publishing review…"
            >
              Publish verified review
            </ShimmerButton>
          </>
        )
      }
    >
        {/* Success Confirmation State */}
        {isSuccess ? (
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h4 className="font-display text-lg font-bold text-slate-950">Thank you for your feedback</h4>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-600">
              Your verified review has been published. It helps future residents make confident housing decisions across Kathmandu Valley.
            </p>
          </div>
        ) : (
          <form id="review-form" onSubmit={handleSubmit} className="space-y-5 text-xs">
            {/* Verified Tenancy Badge */}
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-medium">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                Verified Tenancy: This review is linked to your official tenancy agreement.
              </span>
            </div>

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Overall Rating */}
            <fieldset className="space-y-2">
              <legend className="block text-xs font-semibold text-slate-800">
                Overall experience <span className="text-rose-700">*</span>
              </legend>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating ?? rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => setRating(star)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      aria-label={`${star} star${star === 1 ? '' : 's'}`}
                      aria-pressed={rating === star}
                    >
                      <Star
                        className={`h-6 w-6 transition-colors ${
                          active
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-slate-100 text-slate-200 hover:text-amber-300'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-semibold text-amber-800">
                {RATING_LABELS[hoverRating ?? rating]}
              </p>
            </fieldset>

            {/* Detailed Sub-Ratings */}
            <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
              {/* Cleanliness */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-700">
                  Cleanliness and upkeep
                </span>
                <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label="Cleanliness rating">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverCleanliness ?? cleanlinessRating) >= star;
                    return (
                      <button
                        key={`clean-${star}`}
                        type="button"
                        onMouseEnter={() => setHoverCleanliness(star)}
                        onMouseLeave={() => setHoverCleanliness(null)}
                        onClick={() => setCleanlinessRating(star)}
                        className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        aria-label={`Cleanliness ${star} star${star === 1 ? '' : 's'}`}
                        aria-pressed={cleanlinessRating === star}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-slate-100 text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="block text-[11px] font-semibold text-slate-600">
                  {hoverCleanliness ?? cleanlinessRating} of 5
                </span>
              </div>

              {/* Landlord Communication */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-700">
                  Landlord communication
                </span>
                <div className="flex flex-wrap items-center gap-0.5" role="group" aria-label="Landlord communication rating">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (hoverCommunication ?? communicationRating) >= star;
                    return (
                      <button
                        key={`comm-${star}`}
                        type="button"
                        onMouseEnter={() => setHoverCommunication(star)}
                        onMouseLeave={() => setHoverCommunication(null)}
                        onClick={() => setCommunicationRating(star)}
                        className="flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                        aria-label={`Landlord communication ${star} star${star === 1 ? '' : 's'}`}
                        aria-pressed={communicationRating === star}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            active
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-slate-100 text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="block text-[11px] font-semibold text-slate-600">
                  {hoverCommunication ?? communicationRating} of 5
                </span>
              </div>
            </div>

            {/* Quick Experience Highlights (Tags) */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-800">
                Highlights and utility feedback (select all that apply)
              </span>
              <div className="flex flex-wrap gap-2">
                {QUICK_TAGS.map((tag) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={isSelected}
                      className={`min-h-11 rounded-lg px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                        isSelected
                          ? 'bg-blue-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Written Review */}
            <div className="space-y-2">
              <label htmlFor="review-text" className="block text-xs font-semibold text-slate-800">
                Detailed review
              </label>
              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="Share more details about living here: water schedule reliability, electricity backup, neighborhood safety, landlord support..."
                className="form-input resize-none"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Authentic experiences help Nepali tenants find good homes</span>
                <span>{reviewText.length} / 2000</span>
              </div>
            </div>
          </form>
        )}
    </ModernModal>
  );
}
