import React from 'react';
import { cn } from '@/lib/utils';

export type StatusPillVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'neutral';

export interface StatusPillProps {
  children: React.ReactNode;
  variant?: StatusPillVariant;
  /** Kept for API compatibility. A pulsing dot is intentionally never rendered. */
  pulse?: boolean;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

/**
 * StatusPill — one semantic status language across tenant, landlord, and admin.
 *
 * Color is never the only signal: a dot or icon accompanies the label.
 */
export function StatusPill({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className,
}: StatusPillProps) {
  const variantStyles: Record<StatusPillVariant, { badge: string; dot: string }> = {
    success: {
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      dot: 'bg-emerald-600',
    },
    warning: {
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-amber-600',
    },
    danger: {
      badge: 'bg-rose-50 text-rose-800 border-rose-200',
      dot: 'bg-rose-600',
    },
    info: {
      badge: 'bg-blue-50 text-blue-800 border-blue-200',
      dot: 'bg-blue-600',
    },
    purple: {
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-500',
    },
    neutral: {
      badge: 'bg-slate-50 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
    },
  };

  const currentVariant = variantStyles[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-semibold border rounded-full tracking-tight whitespace-nowrap',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        currentVariant.badge,
        className
      )}
    >
      {icon ? (
        <span className="shrink-0" aria-hidden="true">{icon}</span>
      ) : (
        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', currentVariant.dot)} aria-hidden="true" />
      )}
      <span>{children}</span>
    </span>
  );
}
