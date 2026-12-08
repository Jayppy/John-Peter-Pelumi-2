import React from 'react';

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  accent?: 'gold' | 'neolife';
  as?: 'h1' | 'h2' | 'h3';
  actions?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  kicker,
  title,
  subtitle,
  align = 'left',
  accent = 'gold',
  as = 'h2',
  actions,
  className = '',
}: SectionHeadingProps) {
  const HeadingTag = as;
  const kickerColor =
    accent === 'neolife' ? 'text-[var(--accent-neolife)]' : 'text-[var(--accent-royal)]';

  const sizeClass =
    as === 'h1'
      ? 'text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight'
      : as === 'h2'
      ? 'text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight'
      : 'text-xl sm:text-2xl font-bold tracking-tight';

  const alignClass = align === 'center' ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl';

  return (
    <div
      className={`flex flex-col gap-4 ${
        actions ? 'md:flex-row md:items-end md:justify-between' : ''
      } ${className}`.trim()}
    >
      <div className={`space-y-2.5 ${alignClass}`}>
        {kicker && (
          <p className={`text-xs uppercase tracking-[0.18em] font-semibold ${kickerColor}`}>
            {kicker}
          </p>
        )}
        <HeadingTag className={`font-display text-[var(--text-primary)] ${sizeClass}`}>
          {title}
        </HeadingTag>
        {subtitle && (
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}
