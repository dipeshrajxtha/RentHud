import { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import { RentHubIcon } from '@/components/common/RentHubLogo';

/**
 * Architectural full-screen light initialization loader with Anime.js progress pulse.
 */
export function AppLoadingScreen() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const anim = animate(bar, {
      translateX: ['-100%', '220%'],
      duration: 1350,
      ease: 'inOutExpo',
      loop: true,
    });

    return () => {
      anim.revert();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F8FAFC] text-[#0B1B2B]"
      role="status"
      aria-label="Loading RentHub"
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-card">
          <RentHubIcon variant="original" className="h-10 w-10" />
        </div>

        <div className="w-40 overflow-hidden rounded-full bg-slate-200 h-1">
          <div
            ref={barRef}
            className="h-full w-16 rounded-full bg-[#1565C0]"
            aria-hidden="true"
          />
        </div>

        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
          Initializing RentHub Workspace
        </p>
      </div>
    </div>
  );
}
