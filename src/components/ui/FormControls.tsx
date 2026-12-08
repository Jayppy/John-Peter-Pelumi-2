import React from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  required,
  hint,
  error,
  children,
  className = '',
}: FormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`.trim()}>
      <label htmlFor={id} className="block text-xs font-medium text-[var(--text-secondary)]">
        {label}
        {required && (
          <span className="text-[var(--accent-gold)] ml-1" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

const INPUT_BASE =
  'w-full px-3.5 py-2.5 text-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-200 focus:border-[var(--accent-gold)] focus:outline-none disabled:opacity-60';

export const TextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(({ hasError, className = '', ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={hasError || undefined}
    className={`${INPUT_BASE} min-h-[42px] ${
      hasError ? 'border-red-600 dark:border-red-400' : ''
    } ${className}`.trim()}
    {...props}
  />
));
TextInput.displayName = 'TextInput';

export const TextareaInput = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(({ hasError, className = '', ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={hasError || undefined}
    className={`${INPUT_BASE} leading-relaxed ${
      hasError ? 'border-red-600 dark:border-red-400' : ''
    } ${className}`.trim()}
    {...props}
  />
));
TextareaInput.displayName = 'TextareaInput';

export const SelectInput = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(({ hasError, className = '', children, ...props }, ref) => (
  <select
    ref={ref}
    aria-invalid={hasError || undefined}
    className={`${INPUT_BASE} min-h-[42px] ${
      hasError ? 'border-red-600 dark:border-red-400' : ''
    } ${className}`.trim()}
    {...props}
  >
    {children}
  </select>
));
SelectInput.displayName = 'SelectInput';
