import { useCallback, useId, useRef, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface FilterTab {
  id: string;
  label: string;
  count?: number;
}

export interface FilterTabsProps {
  tabs: FilterTab[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  /** Kept for API compatibility. All tabs now use the product blue / navy accent. */
  accent?: 'blue' | 'indigo' | 'violet';
}

/**
 * FilterTabs — accessible segmented tab switcher with spring layoutId highlight and optional counts.
 */
export function FilterTabs({
  tabs,
  activeId,
  onChange,
  className,
}: FilterTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillId = useId();

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const currentIndex = tabs.findIndex((tab) => tab.id === activeId);
      if (currentIndex < 0) return;

      let nextIndex = currentIndex;
      if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      else return;

      event.preventDefault();
      const nextTab = tabs[nextIndex];
      onChange(nextTab.id);
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    },
    [activeId, onChange, tabs]
  );

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Filter results"
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/90 p-1 text-xs scrollbar-none',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeId === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3.5 py-1.5 font-heading font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] focus-visible:ring-offset-1 sm:min-h-9 cursor-pointer',
              isActive ? 'text-[#0B1B2B]' : 'text-slate-600 hover:text-[#0B1B2B]'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`filter-pill-${pillId}`}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-lg bg-white border border-slate-200/80 shadow-xs"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center">
              {tab.label}
              {tab.count !== undefined && tab.count > 0 ? (
                <span
                  className={cn(
                    'ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-md px-1 font-mono text-[11px] font-bold tabular-nums',
                    isActive ? 'bg-blue-50 text-[#1565C0]' : 'bg-slate-200/80 text-slate-600'
                  )}
                >
                  {tab.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
