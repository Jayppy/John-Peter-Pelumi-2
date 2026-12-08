import React from 'react';

export type CardVariant = 'default' | 'surface' | 'neolife' | 'studio';

const CARD_VARIANTS: Record<CardVariant, string> = {
  default: 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)]',
  surface: 'bg-[var(--bg-surface)] border border-[var(--border-hairline)]',
  neolife: 'bg-[var(--bg-elevated)] border border-[var(--accent-neolife)]/30',
  studio: 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)]',
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4 sm:p-5',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  variant = 'default',
  interactive = false,
  padding = 'md',
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      style={{ boxShadow: 'var(--shadow-card)' }}
      className={`${CARD_VARIANTS[variant]} ${PADDING_MAP[padding]} ${
        interactive
          ? 'transition-[border-color,transform] duration-200 hover:border-[var(--accent-gold)]'
          : ''
      } ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`pb-4 border-b border-[var(--border-hairline)] ${className}`.trim()}>
      {children}
    </div>
  );
}

export function CardBody({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`py-4 ${className}`.trim()}>{children}</div>;
}

export function CardFooter({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`pt-4 border-t border-[var(--border-hairline)] ${className}`.trim()}>
      {children}
    </div>
  );
}
