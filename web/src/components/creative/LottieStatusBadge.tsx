import { Lottie } from 'lottie-react';

// Lightweight programmatic Lottie JSON vector pulse animation (verified beacon)
const VERIFIED_PULSE_JSON = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 60,
  w: 48,
  h: 48,
  nm: 'VerifiedBeacon',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'OuterRipple',
      sr: 1,
      ks: {
        o: { a: 1, k: [{ t: 0, s: [65] }, { t: 58, s: [0] }] },
        s: { a: 1, k: [{ t: 0, s: [35, 35, 100] }, { t: 58, s: [100, 100, 100] }] },
        p: { a: 0, k: [24, 24, 0] },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [36, 36] },
          nm: 'Ring',
        },
        {
          ty: 'st',
          c: { a: 0, k: [0.129, 0.588, 0.953, 1] },
          o: { a: 0, k: 100 },
          w: { a: 0, k: 2.5 },
          nm: 'Stroke',
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'InnerCore',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        s: { a: 0, k: [100, 100, 100] },
        p: { a: 0, k: [24, 24, 0] },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [12, 12] },
          nm: 'Dot',
        },
        {
          ty: 'fl',
          c: { a: 0, k: [0.082, 0.396, 0.753, 1] },
          o: { a: 0, k: 100 },
          nm: 'Fill',
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
  ],
};

interface LottieStatusBadgeProps {
  label?: string;
  className?: string;
}

export function LottieStatusBadge({
  label = 'Telemetry Active',
  className = '',
}: LottieStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 shadow-xs ${className}`}
    >
      <span className="h-5 w-5 shrink-0">
        <Lottie src={VERIFIED_PULSE_JSON} className="h-5 w-5" loop autoplay aria-hidden="true" />
      </span>
      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0B1B2B]">
        {label}
      </span>
    </span>
  );
}
