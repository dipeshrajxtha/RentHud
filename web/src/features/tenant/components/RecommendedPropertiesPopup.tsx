/**
 * RecommendedPropertiesPopup — user-triggered recommendation browser.
 *
 * Recommendations are scored against the tenant's saved preferences and can be
 * filtered, stepped through, saved, opened, or applied. The surface is light and
 * the dialog is focus-safe.
 */

import { useState, useMemo } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Bed,
  Bath,
  CheckCircle2,
  Heart,
  ArrowRight,
  SlidersHorizontal,
  Award,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import type { PropertyListing, TenantPreferences, UnitDetail } from '@/types/tenant';
import { evaluateSurveyMatch } from '../utils/surveyMatcher';
import { ModernModal } from '@/components/ui';

interface RecommendedPropertiesPopupProps {
  isOpen: boolean;
  onClose: () => void;
  properties: PropertyListing[];
  preferences: TenantPreferences | null;
  savedPropertyIds: string[];
  onToggleSave: (id: string) => void;
  onSelectProperty: (property: PropertyListing) => void;
  onApplyProperty: (property: PropertyListing, unit?: UnitDetail) => void;
  onOpenPreferences?: () => void;
}

const NPR = new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 });

export function RecommendedPropertiesPopup({
  isOpen,
  onClose,
  properties,
  preferences,
  savedPropertyIds,
  onToggleSave,
  onSelectProperty,
  onApplyProperty,
  onOpenPreferences,
}: RecommendedPropertiesPopupProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [filterType, setFilterType] = useState<'all' | 'high_match' | 'budget' | 'verified'>('all');

  const scoredProperties = useMemo(() => {
    return properties
      .map((property) => ({
        property,
        match: evaluateSurveyMatch(property, preferences),
      }))
      .sort((a, b) => b.match.matchScore - a.match.matchScore);
  }, [properties, preferences]);

  const filtered = useMemo(() => {
    switch (filterType) {
      case 'high_match':
        return scoredProperties.filter((item) => item.match.matchScore >= 75);
      case 'budget':
        return scoredProperties.filter((item) =>
          item.match.criteria.find((criterion) => criterion.key === 'budget' && criterion.passed)
        );
      case 'verified':
        return scoredProperties.filter((item) =>
          Boolean(item.property.verificationBadges?.length || item.property.landlord?.isVerified)
        );
      case 'all':
      default:
        return scoredProperties.filter(
          (item) => item.match.matchScore > 0 || scoredProperties.length <= 3
        );
    }
  }, [scoredProperties, filterType]);

  const displayList = filtered.length > 0 ? filtered : scoredProperties.slice(0, 6);

  const safeIndex = Math.min(currentIndex, Math.max(0, displayList.length - 1));
  const activeItem = displayList[safeIndex];

  const handleNext = () => {
    if (displayList.length === 0) return;
    setCurrentIndex((previous) => (previous + 1) % displayList.length);
  };

  const handlePrev = () => {
    if (displayList.length === 0) return;
    setCurrentIndex((previous) => (previous - 1 + displayList.length) % displayList.length);
  };

  const currentProp = activeItem?.property;
  const currentMatch = activeItem?.match;
  const isSaved = currentProp ? savedPropertyIds.includes(currentProp.id) : false;
  const isVerified = Boolean(
    currentProp?.verificationBadges?.length || currentProp?.landlord?.isVerified
  );

  const bedrooms = currentProp?.units?.[0]?.bedrooms ?? 1;
  const bathrooms = currentProp?.units?.[0]?.bathrooms ?? 1;
  const totalUnits = currentProp?.units?.length ?? currentProp?.availableUnitsCount ?? 1;

  return (
    <ModernModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="4xl"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-lg font-bold text-slate-950">Recommended homes</span>
          {displayList.length > 0 && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {displayList.length} {displayList.length === 1 ? 'match' : 'matches'}
            </span>
          )}
        </div>
      }
      subtitle="Ordered by how well each home matches the preferences you saved."
      footer={
        <div className="flex w-full flex-col items-start justify-between gap-3 text-xs sm:flex-row sm:items-center">
          {onOpenPreferences ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPreferences();
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-800 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Adjust matching preferences
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="font-semibold text-slate-600 hover:text-slate-900"
          >
            Explore all listings
          </button>
        </div>
      }
    >
      {currentProp ? (
        <div className="space-y-5">
          {/* Filters */}
          <div
            role="group"
            aria-label="Filter recommendations"
            className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 scrollbar-none"
          >
            {(
              [
                { id: 'all', label: 'All matches' },
                { id: 'high_match', label: '75% and above' },
                { id: 'budget', label: 'Within budget' },
                { id: 'verified', label: 'Verified only' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterType(tab.id);
                  setCurrentIndex(0);
                }}
                aria-pressed={filterType === tab.id}
                className={`min-h-8 shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  filterType === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-12">
            {/* Media */}
            <div className="flex flex-col md:col-span-5">
              <div className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src={currentProp.coverPhotoUrl || '/placeholder.png'}
                  alt={currentProp.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />

                {/* Photo scrim for legibility only */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

                <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[11px] font-semibold text-blue-800 shadow-xs backdrop-blur-sm">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    {currentMatch?.matchScore ?? 90}% match
                  </span>
                  {currentMatch?.isPerfectMatch && (
                    <span className="rounded-md border border-amber-200 bg-white/95 px-2 py-1 text-[11px] font-semibold text-amber-900 shadow-xs backdrop-blur-sm">
                      Strong fit
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleSave(currentProp.id)}
                  className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 shadow-xs backdrop-blur-sm transition-colors hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  aria-label={isSaved ? 'Remove from saved homes' : 'Save this home'}
                  aria-pressed={isSaved}
                >
                  <Heart
                    className={`h-4 w-4 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-white/80">
                      {currentProp.city}
                    </span>
                    <div className="font-display text-xl font-bold tabular-nums tracking-tight">
                      NPR {NPR.format(currentProp.minMonthlyRent)}
                      <span className="text-xs font-normal text-white/80"> / month</span>
                    </div>
                  </div>

                  {isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/15 px-2 py-1 text-[11px] font-semibold backdrop-blur-sm">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      Verified
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-500">
                <span className="font-mono">
                  {safeIndex + 1} of {displayList.length}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    aria-label="Previous property"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    aria-label="Next property"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="flex flex-col justify-between gap-4 md:col-span-7">
              <div>
                <h3 className="font-display text-lg font-bold leading-snug text-slate-950 sm:text-xl">
                  {currentProp.title}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                  {currentProp.address}, {currentProp.city}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Bed className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    {bedrooms} BHK
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Bath className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    {bathrooms} bath
                  </span>
                  {totalUnits > 1 && (
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                      {totalUnits} units
                    </span>
                  )}
                </div>

                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      <Compass className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                      Why it matches
                    </span>
                    <span className="font-mono text-xs font-semibold text-blue-800">
                      {currentMatch?.matchScore ?? 90}%
                    </span>
                  </div>

                  <div className="space-y-2">
                    {currentMatch?.criteria && currentMatch.criteria.length > 0 ? (
                      currentMatch.criteria.slice(0, 4).map((criterion) => (
                        <div key={criterion.key} className="flex items-start gap-2 text-xs">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              criterion.passed ? 'text-emerald-700' : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <span className="font-semibold text-slate-700">{criterion.label}: </span>
                            <span
                              className={
                                criterion.passed ? 'text-slate-600' : 'text-slate-500'
                              }
                            >
                              {criterion.detail}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs leading-relaxed text-slate-500">
                        Ranked highly on overall suitability, location, and listing specifications.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2.5 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProperty(currentProp);
                  }}
                  className="btn-secondary w-full justify-center sm:flex-1"
                >
                  View details
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onApplyProperty(currentProp);
                  }}
                  className="btn-primary w-full justify-center sm:flex-1"
                >
                  Apply for this home
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-10 text-center">
          <X className="mx-auto mb-2 h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="text-sm text-slate-600">No recommendations match this filter.</p>
        </div>
      )}
    </ModernModal>
  );
}
