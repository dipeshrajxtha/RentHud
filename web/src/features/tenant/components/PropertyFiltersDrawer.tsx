/**
 * PropertyFiltersDrawer — accessible, draft-first filtering.
 *
 * The drawer edits a local draft. Nothing is applied until the user chooses
 * "Show results", so a half-finished filter set never changes the listing grid
 * behind the sheet.
 */

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, RotateCcw, Check, Droplet, Car, Wifi, Zap, Heart, Sun, ShieldCheck } from 'lucide-react';
import type { SearchFilters } from '@/types/tenant';
import { FormInput, ShimmerButton } from '@/components/ui';

interface PropertyFiltersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onChange: (updated: Partial<SearchFilters>) => void;
  onReset: () => void;
}

const AMENITIES_LIST = [
  { id: 'water', label: '24/7 treated water', icon: Droplet },
  { id: 'parking', label: 'Dedicated parking', icon: Car },
  { id: 'wifi', label: 'High-speed Wi-Fi', icon: Wifi },
  { id: 'backup', label: 'Power backup (solar or generator)', icon: Zap },
  { id: 'pet', label: 'Pet-friendly', icon: Heart },
  { id: 'balcony', label: 'Balcony or terrace', icon: Sun },
];

const EMPTY_FILTERS: Partial<SearchFilters> = {
  minRent: 0,
  maxRent: 0,
  bedrooms: 'all',
  bathrooms: 'all',
  amenities: [],
  verifiedOnly: false,
};

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function PropertyFiltersDrawer({
  isOpen,
  onClose,
  filters,
  onChange,
  onReset,
}: PropertyFiltersDrawerProps) {
  const [draft, setDraft] = useState<SearchFilters>(filters);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (isOpen) setDraft(filters);
  }, [isOpen, filters]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    }, 40);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen, onClose]);

  const setDraftField = useCallback((updated: Partial<SearchFilters>) => {
    setDraft((current) => ({ ...current, ...updated }));
  }, []);

  const toggleAmenity = (slug: string) => {
    setDraft((current) => ({
      ...current,
      amenities: current.amenities.includes(slug)
        ? current.amenities.filter((item) => item !== slug)
        : [...current.amenities, slug],
    }));
  };

  const handleApply = () => {
    onChange({
      minRent: draft.minRent,
      maxRent: draft.maxRent,
      bedrooms: draft.bedrooms,
      bathrooms: draft.bathrooms,
      amenities: draft.amenities,
      verifiedOnly: draft.verifiedOnly,
    });
    onClose();
  };

  const handleReset = () => {
    onReset();
    setDraft((current) => ({ ...current, ...EMPTY_FILTERS }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduceMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 id={titleId} className="font-display text-base font-bold text-slate-950">
                  Filter rentals
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Narrow the list, then apply when you are ready.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 text-xs text-slate-700 sm:p-6">
              <fieldset>
                <legend className="mb-2 block font-display text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Monthly rent (NPR)
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  <FormInput
                    label="Minimum"
                    type="number"
                    inputMode="numeric"
                    step="5000"
                    min="0"
                    value={draft.minRent || ''}
                    onChange={(event) => setDraftField({ minRent: Number(event.target.value) || 0 })}
                    placeholder="15,000"
                  />
                  <FormInput
                    label="Maximum"
                    type="number"
                    inputMode="numeric"
                    step="5000"
                    min="0"
                    value={draft.maxRent || ''}
                    onChange={(event) => setDraftField({ maxRent: Number(event.target.value) || 0 })}
                    placeholder="60,000"
                  />
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 block font-display text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Bedrooms
                </legend>
                <div className="grid grid-cols-5 gap-2">
                  {(['all', 1, 2, 3, 4] as const).map((bedrooms) => {
                    const isSelected = draft.bedrooms === bedrooms;
                    return (
                      <label
                        key={String(bedrooms)}
                        className={`flex cursor-pointer items-center justify-center rounded-lg border px-1 py-2 text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-1 ${
                          isSelected
                            ? 'border-blue-300 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="filter-bedrooms"
                          value={bedrooms}
                          checked={isSelected}
                          onChange={() => setDraftField({ bedrooms })}
                          className="sr-only"
                        />
                        {bedrooms === 'all' ? 'Any' : `${bedrooms} BHK`}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 block font-display text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Bathrooms
                </legend>
                <div className="grid grid-cols-4 gap-2">
                  {(['all', 1, 2, 3] as const).map((bathrooms) => {
                    const isSelected = draft.bathrooms === bathrooms;
                    return (
                      <label
                        key={String(bathrooms)}
                        className={`flex cursor-pointer items-center justify-center rounded-lg border px-1 py-2 text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-1 ${
                          isSelected
                            ? 'border-blue-300 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="filter-bathrooms"
                          value={bathrooms}
                          checked={isSelected}
                          onChange={() => setDraftField({ bathrooms })}
                          className="sr-only"
                        />
                        {bathrooms === 'all' ? 'Any' : `${bathrooms}+`}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 block font-display text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Must-have amenities
                </legend>
                <div className="space-y-2">
                  {AMENITIES_LIST.map((amenity) => {
                    const Icon = amenity.icon;
                    const isChecked = draft.amenities.includes(amenity.id);

                    return (
                      <label
                        key={amenity.id}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-1 ${
                          isChecked
                            ? 'border-blue-300 bg-blue-50/70 text-blue-900'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleAmenity(amenity.id)}
                          className="sr-only"
                        />
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${isChecked ? 'text-blue-700' : 'text-slate-500'}`}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium">{amenity.label}</span>
                        </span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            isChecked
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {isChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-1">
                <span className="flex min-w-0 items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold text-slate-900">
                      Verified listings only
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                      Show homes with title-deed verification on file.
                    </span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={draft.verifiedOnly}
                  onChange={(event) => setDraftField({ verifiedOnly: event.target.checked })}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 p-4">
              <ShimmerButton
                type="button"
                variant="outline"
                size="md"
                onClick={handleReset}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reset all
              </ShimmerButton>

              <ShimmerButton type="button" variant="primary" size="md" onClick={handleApply}>
                Show results
              </ShimmerButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
