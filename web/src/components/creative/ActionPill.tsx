import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ActionPillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'navy' | 'blue' | 'outline' | 'subtle';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

/**
 * OriginKit & Kokonut-inspired tactile button with dual-sliding directional arrow
 * and architectural border treatment tailored for light editorial surfaces.
 */
export function ActionPill({
  children,
  variant = 'navy',
  size = 'md',
  icon,
  className,
  disabled,
  ...props
}: ActionPillProps) {
  const reduceMotion = useReducedMotion();

  const variantStyles: Record<NonNullable<ActionPillProps['variant']>, string> = {
    navy: 'bg-[#0B1B2B] text-white border-[#0B1B2B] hover:bg-[#132d45] shadow-sm hover:shadow-md',
    blue: 'bg-[#1565C0] text-white border-[#1565C0] hover:bg-[#1976D2] shadow-brand-sm',
    outline: 'bg-white text-[#0B1B2B] border-slate-300 hover:border-[#1565C0] hover:text-[#1565C0] shadow-xs',
    subtle: 'bg-slate-100 text-[#0B1B2B] border-slate-200 hover:bg-slate-200/70',
  };

  const sizeStyles: Record<NonNullable<ActionPillProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs gap-2',
    md: 'h-11 px-5 text-sm gap-2.5',
    lg: 'h-12 px-6 text-sm gap-3',
  };

  return (
    <motion.button
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.98 }}
      disabled={disabled}
      className={cn(
        'group relative inline-flex items-center justify-center rounded-xl border font-heading font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...(props as any)}
    >
      <span>{children}</span>
      <span className="relative inline-flex h-4 w-4 items-center justify-center overflow-hidden">
        <span className="inline-flex transition-transform duration-300 ease-out group-hover:-translate-y-4 group-hover:translate-x-4">
          {icon ?? <ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 inline-flex translate-y-4 -translate-x-4 transition-transform duration-300 ease-out group-hover:translate-x-0 group-hover:translate-y-0"
        >
          {icon ?? <ArrowUpRight className="h-4 w-4 text-[#38bdf8]" aria-hidden="true" />}
        </span>
      </span>
    </motion.button>
  );
}
