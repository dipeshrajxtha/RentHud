import { useEffect, useRef } from 'react';
import { animate, svg } from 'animejs';
import { cn } from '@/lib/utils';

interface SpatialBlueprintSvgProps {
  className?: string;
}

/**
 * Architectural elevation + GIS telemetry blueprint animated with Anime.js v4.
 * Drawn in Midnight Navy (#0B1B2B), Secondary Blue (#1565C0), and Telemetry (#38bdf8)
 * against crisp white drafting paper.
 */
export function SpatialBlueprintSvg({ className }: SpatialBlueprintSvgProps) {
  const rootRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const drawableLines = svg.createDrawable(el.querySelectorAll('.bp-draw'));
    const drawAnim = animate(drawableLines, {
      draw: ['0 0', '0 1'],
      ease: 'outExpo',
      duration: 1400,
      delay: (_el: unknown, index = 0) => index * 90,
    });

    const pulseAnim = animate(el.querySelectorAll('.bp-beacon'), {
      scale: [1, 1.85],
      opacity: [0.65, 0],
      duration: 2400,
      loop: true,
      ease: 'outCubic',
      delay: (_el: unknown, index = 0) => index * 450,
    });

    return () => {
      drawAnim.revert();
      pulseAnim.revert();
    };
  }, []);

  return (
    <svg
      ref={rootRef}
      viewBox="0 0 420 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('w-full h-auto select-none', className)}
      aria-label="Kathmandu architectural spatial wireframe"
    >
      {/* Subtle architectural drafting grid */}
      <defs>
        <pattern id="rh-draft-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" stroke="#E2E8F0" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="420" height="260" rx="16" fill="#FFFFFF" />
      <rect x="8" y="8" width="404" height="244" rx="12" fill="url(#rh-draft-grid)" />

      {/* Ground datum axis */}
      <path className="bp-draw" d="M 32 214 L 388 214" stroke="#0B1B2B" strokeWidth="1.5" strokeLinecap="round" />

      {/* Primary modern residential massing — left annex */}
      <path
        className="bp-draw"
        d="M 64 214 L 64 128 L 166 106 L 166 214"
        stroke="#0B1B2B"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path className="bp-draw" d="M 80 150 H 112 V 184 H 80 Z" stroke="#1565C0" strokeWidth="1.25" />
      <path className="bp-draw" d="M 124 146 H 150 V 184 H 124 Z" stroke="#1565C0" strokeWidth="1.25" />

      {/* Featured glass atrium volume — center tower */}
      <path
        className="bp-draw"
        d="M 166 214 L 166 64 L 278 48 L 278 214"
        stroke="#0B1B2B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path className="bp-draw" d="M 184 88 H 260" stroke="#2196F3" strokeWidth="1.2" />
      <path className="bp-draw" d="M 184 126 H 260" stroke="#2196F3" strokeWidth="1.2" />
      <path className="bp-draw" d="M 184 164 H 260" stroke="#2196F3" strokeWidth="1.2" />
      <path className="bp-draw" d="M 222 88 V 214" stroke="#CBD5E1" strokeWidth="1" />

      {/* Sunlit courtyard pergola — right wing */}
      <path
        className="bp-draw"
        d="M 278 134 L 352 146 L 352 214"
        stroke="#132d45"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path className="bp-draw" d="M 294 164 H 336 V 214" stroke="#94A3B8" strokeWidth="1.2" />

      {/* Altitude dimension callout */}
      <path className="bp-draw" d="M 38 64 V 214" stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
      <path className="bp-draw" d="M 32 64 H 44" stroke="#1565C0" strokeWidth="1.2" />

      {/* Geospatial telemetry rings around Kathmandu Valley coordinates */}
      <g transform="translate(222 106)">
        <circle className="bp-beacon" r="10" stroke="#38bdf8" strokeWidth="1.5" />
        <circle className="bp-beacon" r="10" stroke="#2196F3" strokeWidth="1.2" />
        <circle r="4.5" fill="#1565C0" stroke="#FFFFFF" strokeWidth="1.5" />
      </g>

      {/* Coordinate telemetry tag */}
      <rect x="288" y="22" width="110" height="24" rx="6" fill="#0B1B2B" />
      <circle cx="301" cy="34" r="3" fill="#38bdf8" />
      <text
        x="311"
        y="38"
        fill="#FFFFFF"
        fontSize="9.5"
        fontFamily="Geist Mono, monospace"
        fontWeight="600"
      >
        27.7172° N
      </text>
    </svg>
  );
}
