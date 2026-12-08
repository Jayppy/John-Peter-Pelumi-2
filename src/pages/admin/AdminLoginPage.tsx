import { useEffect } from 'react';
import { Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { JppLogo } from '../../components/JppLogo';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';

export function AdminLoginPage() {
  const { user, authReady, isAdmin, authError, loginWithGoogle, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authReady && user && isAdmin) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authReady, user, isAdmin, navigate]);

  return (
    <>
      <SeoHead path="/admin/login" title="Administrator Sign In" />
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="max-w-md w-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 space-y-6">
          <div className="flex items-center justify-between">
            <JppLogo size="sm" />
            <Lock className="w-4 h-4 text-[var(--accent-gold)]" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold">Administration Console</h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Private workspace for John Peter Pelumi. Sign in with your verified administrator Google account. Public account registration is disabled.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="border border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300"
            >
              {authError}
            </div>
          )}

          {user && !isAdmin && (
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3 text-xs">
              <p className="text-[var(--text-secondary)]">
                Signed in as <strong>{user.email}</strong>, which does not hold administrator privileges.
              </p>
              <button
                type="button"
                onClick={logout}
                className="underline underline-offset-2 font-medium text-[var(--text-primary)]"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full px-5 py-3 text-sm font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90 transition-opacity"
          >
            Sign In with Google
          </button>

          <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <Link to="/" className="hover:text-[var(--text-primary)] underline underline-offset-2">
              Return to Public Website
            </Link>
            <span>Firebase Auth Protected</span>
          </div>
        </div>
      </div>
    </>
  );
}
