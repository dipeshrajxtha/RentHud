import React, { forwardRef, useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
  containerClassName?: string;
}

/**
 * FormInput — accessible, light-first field.
 * Labels are always visible; errors and hints are programmatically associated.
 */
export const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      isPassword = false,
      type = 'text',
      className,
      containerClassName,
      id,
      required,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className={cn('w-full space-y-1.5', containerClassName)}>
        {label ? (
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor={inputId}
              className="block text-xs font-semibold tracking-tight text-slate-700"
            >
              {label}
              {required ? <span className="ml-1 font-bold text-rose-600" aria-hidden="true">*</span> : null}
            </label>
            {hint ? (
              <span id={hintId} className="text-[11px] text-slate-500">
                {hint}
              </span>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            'group relative flex min-h-11 items-center rounded-[10px] border bg-white shadow-xs transition-[border-color,box-shadow] duration-200',
            error
              ? 'border-rose-300 ring-2 ring-rose-500/10 focus-within:border-rose-500 focus-within:ring-rose-500/20'
              : 'border-slate-300 hover:border-slate-400 focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-500/10'
          )}
        >
          {leftIcon ? (
            <div className="flex shrink-0 items-center justify-center pl-3.5 pr-1 text-slate-500" aria-hidden="true">
              {leftIcon}
            </div>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            type={inputType}
            required={required}
            aria-required={required || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              'min-h-11 w-full bg-transparent px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
              leftIcon ? 'pl-2' : '',
              isPassword || rightIcon ? 'pr-2' : '',
              className
            )}
            {...props}
          />

          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="mr-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          ) : rightIcon ? (
            <div className="flex shrink-0 items-center justify-center pl-1 pr-3.5 text-slate-500" aria-hidden="true">
              {rightIcon}
            </div>
          ) : null}
        </div>

        {error ? (
          <div id={errorId} role="alert" className="flex items-start gap-1.5 pt-0.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>
    );
  }
);

FormInput.displayName = 'FormInput';
