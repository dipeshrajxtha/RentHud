/**
 * PropertyCard — the primary discovery unit.
 *
 * One price line, one title, one clear primary action, one save control.
 * The entire card is not a click target; the image and title are real buttons,
 * so keyboard users never land on a non-semantic div.
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Heart,
  MapPin,
  Bed,
  Bath,
  ShieldCheck,
  Star,
  ArrowRight,
  Camera,
  Target,
} from 'lucide-react';
import type { PropertyListing } from '@/types/tenant';
import type { SurveyMatchResult } from '../utils/surveyMatcher';

interface PropertyCardProps {
  property: PropertyListing;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelect: (property: PropertyListing) => void;
  onApply: (property: PropertyListing) => void;
  surveyMatch?: SurveyMatchResult;
}

const NPR = new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 });

export function PropertyCard({
  property,
  isSaved,
  onToggleSave,
  onSelect,
  onApply,
  surveyMatch,
}: PropertyCardProps) {
  const [imageError, setImageError] = useState(false);
  const fallbackImage = '/placeholder.png';

  const unitBedrooms = property.units.map((unit) => unit.bedrooms).filter(Number.isFinite);
  const minBedrooms = unitBedrooms.length > 0 ? Math.min(...unitBedrooms) : null;
  const maxBedrooms = unitBedrooms.length > 0 ? Math.max(...unitBedrooms) : null;
  const bedroomsLabel =
    minBedrooms === null || maxBedrooms === null
      ? 'Layout on request'
      : minBedrooms === maxBedrooms
      ? `${minBedrooms} BHK`
      : `${minBedrooms}–${maxBedrooms} BHK`;

  const photosCount = property.photos?.length || (property.coverPhotoUrl ? 1 : 0);
  const isVerified = property.verificationBadges.length > 0;
  const hasStrongMatch = Boolean(surveyMatch && surveyMatch.matchScore >= 70);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      {/* Photo */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-slate-100">
        <img
          src={imageError ? fallbackImage : property.coverPhotoUrl || fallbackImage}
          alt=""
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          loading="lazy"
          decoding="async"
          width={800}
          height={500}
        />

        {/* Full-image open target, placed below the save control */}
        <button
          type="button"
          onClick={() => onSelect(property)}
          className="absolute inset-0 z-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
          aria-label={`View ${property.title}`}
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {isVerified && (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white/95 px-2 py-1 text-[11px] font-semibold text-emerald-800 shadow-xs backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                Verified title
              </span>
            )}
            {hasStrongMatch && (
              <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white/95 px-2 py-1 text-[11px] font-semibold text-blue-800 shadow-xs backdrop-blur-sm">
                <Target className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                {surveyMatch?.matchScore}% match
              </span>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={(event) => {
              event.stopPropagation();
              onToggleSave(property.id);
            }}
            className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-500 shadow-xs backdrop-blur-sm transition-colors hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label={isSaved ? `Remove ${property.title} from saved homes` : `Save ${property.title}`}
            aria-pressed={isSaved}
          >
            <Heart
              className={`h-4 w-4 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`}
              aria-hidden="true"
            />
          </motion.button>
        </div>

        <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 flex items-center justify-between gap-2 text-[11px] font-medium">
          <span className="rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-slate-700 shadow-xs backdrop-blur-sm">
            {property.availableUnitsCount} {property.availableUnitsCount === 1 ? 'home' : 'homes'} available
          </span>
          <div className="flex items-center gap-1.5">
            {photosCount > 1 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-slate-700 shadow-xs backdrop-blur-sm">
                <Camera className="h-3 w-3" aria-hidden="true" />
                {photosCount}
              </span>
            )}
            <span className="rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-slate-700 shadow-xs backdrop-blur-sm">
              {property.city}
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="min-w-0 truncate">
              <span className="font-mono text-base font-bold tabular-nums tracking-tight text-[#0B1B2B] sm:text-lg">
                NPR {NPR.format(property.minMonthlyRent)}
              </span>
              {property.minMonthlyRent !== property.maxMonthlyRent && (
                <span className="font-mono text-xs text-slate-500"> – {NPR.format(property.maxMonthlyRent)}</span>
              )}
              <span className="text-xs font-normal text-slate-500"> / mo</span>
            </div>

            {property.reviewsSummary &&
            property.reviewsSummary.totalReviews > 0 &&
            property.reviewsSummary.averageRating ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                {property.reviewsSummary.averageRating.toFixed(1)}
                <span className="font-normal text-amber-700">
                  ({property.reviewsSummary.totalReviews})
                </span>
              </span>
            ) : null}
          </div>

          <h3 className="truncate">
            <button
              type="button"
              onClick={() => onSelect(property)}
              className="max-w-full truncate text-left font-serif text-base font-semibold text-[#0B1B2B] transition-colors hover:text-[#1565C0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] focus-visible:ring-offset-2"
              title={property.title}
            >
              {property.title}
            </button>
          </h3>

          <p className="mb-2.5 mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1565C0]" aria-hidden="true" />
            <span className="truncate">
              {property.address}, {property.city}
            </span>
          </p>

          <div className="my-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#132d45]">
            <span className="flex items-center gap-1.5">
              <Bed className="h-3.5 w-3.5 text-[#1565C0]" aria-hidden="true" />
              {bedroomsLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <Bath className="h-3.5 w-3.5 text-[#1565C0]" aria-hidden="true" />
              {property.units[0]?.bathrooms ?? 1} bath
            </span>
            {property.units[0]?.areaSqft ? (
              <span className="font-mono text-[11px] tabular-nums">{property.units[0].areaSqft} sq ft</span>
            ) : null}
          </div>

          <div className="mt-2.5 flex h-7 flex-wrap gap-1.5 overflow-hidden content-start">
            {property.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity.id}
                className="whitespace-nowrap rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-600"
              >
                {amenity.name}
              </span>
            ))}
            {property.amenities.length > 3 && (
              <span className="whitespace-nowrap rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500">
                +{property.amenities.length - 3} more
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={() => onSelect(property)}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B1B2B] px-3 font-heading text-xs font-semibold text-white transition-colors hover:bg-[#132d45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] focus-visible:ring-offset-2"
          >
            View home
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onApply(property)}
            className="btn-secondary btn-sm justify-center font-heading"
          >
            Apply
          </button>
        </div>
      </div>
    </article>
  );
}
