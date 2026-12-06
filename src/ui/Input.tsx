import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leftIcon?: ReactNode;
}

const inputBase =
  'w-full h-10 px-3 text-sm rounded-md bg-white/80 border border-line text-ink placeholder:text-inkFaint focus:outline-none focus:shadow-ring focus:border-accent/40 disabled:opacity-60';

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, leftIcon, className, ...rest },
  ref,
) {
  if (leftIcon) {
    return (
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-inkFaint pointer-events-none">{leftIcon}</span>
        <input
          ref={ref}
          className={cn(inputBase, 'pl-9', invalid && 'border-danger/60 focus:border-danger', className)}
          {...rest}
        />
      </div>
    );
  }
  return (
    <input
      ref={ref}
      className={cn(inputBase, invalid && 'border-danger/60 focus:border-danger', className)}
      {...rest}
    />
  );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { invalid, className, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'w-full px-3 py-2 text-sm rounded-md bg-white/80 border border-line text-ink placeholder:text-inkFaint focus:outline-none focus:shadow-ring focus:border-accent/40 disabled:opacity-60 resize-y min-h-[80px]',
        invalid && 'border-danger/60 focus:border-danger',
        className,
      )}
      {...rest}
    />
  );
});

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function Field({ label, hint, error, required, children }: FieldProps) {
  return (
    <label className="block">
      {label ? (
        <span className="block text-xs font-medium text-inkDim mb-1.5">
          {label}
          {required ? <span className="text-danger ml-0.5">*</span> : null}
        </span>
      ) : null}
      {children}
      {error ? (
        <span className="block text-xs text-danger mt-1">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-inkFaint mt-1">{hint}</span>
      ) : null}
    </label>
  );
}
