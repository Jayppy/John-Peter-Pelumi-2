import React from 'react';
import { Loader2 } from 'lucide-react';
import { Link, type LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'neolife' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--cta-bg)] text-[var(--cta-fg)] font-semibold border border-transparent hover:bg-[var(--cta-bg-hover)] shadow-xs',
  secondary:
    'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-hairline)] hover:border-[var(--accent-royal)] hover:text-[var(--accent-royal)] hover:bg-[var(--bg-surface)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:text-[var(--accent-royal)] hover:bg-[var(--bg-surface)]',
  neolife:
    'bg-[var(--accent-neolife-btn)] text-white font-semibold border border-transparent hover:opacity-90',
  danger:
    'bg-red-700 text-white border border-transparent hover:bg-red-800',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs min-h-[36px]',
  md: 'px-5 py-2.5 text-sm min-h-[40px]',
  lg: 'px-6 py-3 text-sm min-h-[44px]',
};

const BASE_INTERACTION =
  'inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 transition-[opacity,transform,background-color,border-color,color] duration-200 ease-out active:scale-[0.99] disabled:opacity-55 disabled:pointer-events-none cursor-pointer';

export function getButtonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className = ''
): string {
  return `${BASE_INTERACTION} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={getButtonClasses(variant, size, className)}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

export interface ActionLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function ActionLink({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ActionLinkProps) {
  return (
    <Link className={getButtonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
