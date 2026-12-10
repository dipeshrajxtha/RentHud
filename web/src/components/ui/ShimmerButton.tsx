import React from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ShimmerButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  isLoading?: boolean;
  loadingText?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/**
 * The single action button used across RentHub.
 *
 * The historical name is preserved so call sites keep working, but the
 * perpetual shimmer/gradient treatment was removed: the product reads as a
 * calm, credible utility, not a SaaS landing page.
 */
export function ShimmerButton({
  children,
  isLoading = false,
  loadingText = 'Working…',
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  className,
  disabled,
  ...props
}: ShimmerButtonProps) {
  const reduceMotion = useReducedMotion();

  const sizeClasses = {
    sm: 'btn-sm',
    md: 'btn-md',
    lg: 'btn-lg',
  };

  const variantClasses = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    outline: 'btn-secondary',
    danger: 'btn-danger',
    ghost: 'btn-ghost',
  };

  return (
    <motion.button
      whileTap={reduceMotion || disabled || isLoading ? undefined : { scale: 0.985 }}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'btn',
        sizeClasses[size],
        variantClasses[variant],
        'focus-visible:outline-none',
        className
      )}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span>{loadingText}</span>
        </>
      ) : (
        <>
          {leftIcon ? <span className="shrink-0" aria-hidden="true">{leftIcon}</span> : null}
          <span>{children}</span>
          {rightIcon ? <span className="shrink-0" aria-hidden="true">{rightIcon}</span> : null}
        </>
      )}
    </motion.button>
  );
}
