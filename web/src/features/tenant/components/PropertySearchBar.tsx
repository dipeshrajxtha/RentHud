/**
 * PropertySearchBar — progressive discovery controls.
 *
 * Search is debounced and owned locally so typing does not refetch the whole
 * listing catalogue on every keystroke. Advanced options live in the filter
 * drawer; the bar keeps only the controls people change most often.
 */

import { useEffect, useMemo, useRef, useState, type ElementType } from 'react';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  LayoutGrid,
  Map,
  Columns,
  X,
} from 'lucide-react';
import type { SearchFilters } from '@/types/tenant';
import { resolveLocationFromQuery } from '../utils/locationResolver';

export type ViewMode = 'grid' | 'split' | 'map';

interface PropertySearchBarProps {
  filters: SearchFilters;
  onChange: (updated: Partial<SearchFilters>) => void;
  onOpenFilters: () => void;
  activeFilterCount: number;
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
}

const CITIES = ['All', 'Kathmandu', 'Lalitpur', 'Bhaktapur'] as const;

export function PropertySearchBar({
  filters,
  onChange,
  onOpenFilters,
  activeFilterCount,
  viewMode = 'grid',
  onViewModeChange,
}: PropertySearchBarProps) {
  const [query, setQuery] = useState(filters.searchQuery);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Sync only when the parent resets or changes the query externally.
  useEffect(() => {
    setQuery(filters.searchQuery);
  }, [filters.searchQuery]);

  // Debounce the emitted query; coordinate lookup happens once, not per key.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === filters.searchQuery) return;

    const timer = window.setTimeout(() => {
      const matched = resolveLocationFromQuery(trimmed);
      onChangeRef.current({
        searchQuery: trimmed,
        ...(matched
          ? { centerCoords: { latitude: matched.latitude, longitude: matched.longitude } }
          : {}),
      });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query, filters.searchQuery]);

  const matchedLocation = useMemo(() => resolveLocationFromQuery(query), [query]);

  const handleClear = () => {
    setQuery('');
  };

  const viewOptions: { id: ViewMode; label: string; icon: ElementType }[] = [
    { id: 'grid', label: 'Grid view', icon: LayoutGrid },
    { id: 'split', label: 'List and map', icon: Columns },
    { id: 'map', label: 'Map view', icon: Map },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="property-search" className="sr-only">
            Search rentals by neighbourhood, street, or building
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1565C0]"
            aria-hidden="true"
          />
          <input
            id="property-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Sanepa, Jhamsikhel, Lazimpat, Baneshwor…"
            className="h-11 w-full rounded-xl border border-slate-300 bg-[#F8FAFC] pl-10 pr-20 font-sans text-sm text-[#0B1B2B] placeholder:text-slate-500 transition-[border-color,background-color,box-shadow] focus:bg-white focus:border-[#2196F3] focus:outline-none focus:ring-4 focus:ring-[#2196F3]/12"
          />
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="Clear property search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : matchedLocation && matchedLocation.name !== 'All' ? (
            <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 text-[11px] font-medium text-blue-700 sm:inline-flex">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {matchedLocation.name}
            </span>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Filter by city"
          className="flex items-center gap-1 overflow-x-auto scrollbar-none"
        >
          {CITIES.map((city) => {
            const isSelected = filters.city === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => onChange({ city })}
                aria-pressed={isSelected}
                className={`h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenFilters}
            aria-haspopup="dialog"
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeFilterCount > 0
                ? 'border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold tabular-nums text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {onViewModeChange && (
            <div
              role="group"
              aria-label="Change listing layout"
              className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              {viewOptions.map((option) => {
                const Icon = option.icon;
                const isActive = viewMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onViewModeChange(option.id)}
                    aria-pressed={isActive}
                    aria-label={option.label}
                    title={option.label}
                    className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-500 hover:bg-white/70 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Bedrooms
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="Filter by bedrooms">
            {(['all', 1, 2, 3, 4] as const).map((bedrooms) => {
              const isSelected = filters.bedrooms === bedrooms;
              return (
                <button
                  key={String(bedrooms)}
                  type="button"
                  onClick={() => onChange({ bedrooms })}
                  aria-pressed={isSelected}
                  className={`h-8 rounded-lg px-2.5 font-heading text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] ${
                    isSelected
                      ? 'bg-[#0B1B2B] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {bedrooms === 'all' ? 'Any' : `${bedrooms} BHK`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="property-sort" className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Sort
          </label>
          <select
            id="property-sort"
            value={filters.sortBy}
            onChange={(event) =>
              onChange({ sortBy: event.target.value as SearchFilters['sortBy'] })
            }
            className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 font-heading text-xs font-medium text-[#0B1B2B] focus:border-[#2196F3] focus:outline-none focus:ring-2 focus:ring-[#2196F3]/20"
          >
            <option value="recommended">Recommended</option>
            <option value="price_asc">Rent: low to high</option>
            <option value="price_desc">Rent: high to low</option>
            <option value="rating">Highest rated</option>
            <option value="verified">Verified first</option>
          </select>
        </div>
      </div>
    </div>
  );
}
