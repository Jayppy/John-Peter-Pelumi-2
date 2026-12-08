import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, TriangleAlert } from 'lucide-react';

export function LoadingState({
  label = 'Loading content...',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`py-12 px-4 flex flex-col items-center justify-center gap-3 text-center text-[var(--text-muted)] ${className}`.trim()}
    >
      <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-gold)]" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function SkeletonBlock({ className = 'h-24 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-[var(--bg-surface)] border border-[var(--border-hairline)] animate-pulse motion-reduce:animate-none ${className}`.trim()}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  className = '',
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 sm:p-10 text-center space-y-3 ${className}`.trim()}
    >
      <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
        {title}
      </h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export type NotificationTone = 'success' | 'warning' | 'error' | 'info';

const TONE_STYLES: Record<
  NotificationTone,
  { style: React.CSSProperties; icon: React.ComponentType<{ className?: string }>; label: string }
> = {
  success: {
    style: {
      backgroundColor: 'var(--status-success-bg)',
      borderColor: 'var(--status-success-border)',
      color: 'var(--status-success-text)',
    },
    icon: CheckCircle2,
    label: 'Confirmed',
  },
  warning: {
    style: {
      backgroundColor: 'var(--status-warning-bg)',
      borderColor: 'var(--status-warning-border)',
      color: 'var(--status-warning-text)',
    },
    icon: TriangleAlert,
    label: 'Notice',
  },
  error: {
    style: {
      backgroundColor: 'var(--status-error-bg)',
      borderColor: 'var(--status-error-border)',
      color: 'var(--status-error-text)',
    },
    icon: AlertCircle,
    label: 'Action Needed',
  },
  info: {
    style: {
      backgroundColor: 'var(--status-info-bg)',
      borderColor: 'var(--status-info-border)',
      color: 'var(--status-info-text)',
    },
    icon: Info,
    label: 'Information',
  },
};

export function NotificationMessage({
  tone = 'info',
  title,
  message,
  action,
  className = '',
}: {
  tone?: NotificationTone;
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const cfg = TONE_STYLES[tone];
  const Icon = cfg.icon;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      style={cfg.style}
      className={`border p-4 flex items-start justify-between gap-3 text-xs sm:text-sm ${className}`.trim()}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5 min-w-0">
          <p className="font-semibold">{title || cfg.label}</p>
          <p className="opacity-90 leading-relaxed">{message}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
