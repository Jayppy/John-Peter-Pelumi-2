import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage =
        'Something went wrong while loading this section. Please reload the page or return home.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage =
          'Access to this record is restricted by security rules. Sign in with an authorized account if you are an administrator.';
      }
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <div className="max-w-lg w-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8">
            <p className="text-xs tracking-wider uppercase text-[var(--accent-gold)] mb-2">
              Notice
            </p>
            <h2 className="font-display text-2xl font-semibold mb-3">
              Unable to Display View
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">{friendlyMessage}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-5 py-2.5 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-5 py-2.5 text-sm font-medium border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)] transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
