import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Coins,
  FileText,
  FolderKanban,
  Globe,
  Inbox,
  LayoutDashboard,
  Languages,
  LogOut,
  Menu,
  MessageSquareQuote,
  Moon,
  Package,
  Settings,
  Sliders,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import { JppLogo } from '../../components/JppLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/pages', label: 'Pages & Story', icon: FileText },
  { to: '/admin/products', label: 'NeoLife Products', icon: Package },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { to: '/admin/projects', label: '74 Studio Projects', icon: FolderKanban },
  { to: '/admin/content', label: 'Content & Blog', icon: FileText },
  { to: '/admin/resources', label: 'Resources Library', icon: Sliders },
  { to: '/admin/ebooks', label: 'AI eBook Pack', icon: BookOpen },
  { to: '/admin/leads', label: 'Captured Leads', icon: Users },
  { to: '/admin/enquiries', label: 'Enquiries Inbox', icon: Inbox },
  { to: '/admin/analytics', label: 'Analytics & Ads', icon: BarChart3 },
  { to: '/admin/languages', label: 'Languages', icon: Languages },
  { to: '/admin/currencies', label: 'Currencies & FX', icon: Coins },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings },
] as const;

export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, authReady, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-sm">
        Verifying administrator session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          <div className="h-16 px-5 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <Link to="/admin/dashboard" className="shrink-0">
              <JppLogo size="sm" compact />
            </Link>
            <span className="text-xs font-medium text-[var(--text-primary)] truncate">
              JPP Admin
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-[var(--text-muted)]"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[var(--border-hairline)] space-y-3">
          <div className="text-xs">
            <p className="font-medium text-[var(--text-primary)] truncate">
              {user.displayName || 'Administrator'}
            </p>
            <p className="text-[var(--text-muted)] truncate">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-canvas)]"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-red-700 dark:text-red-400 hover:bg-[var(--bg-canvas)]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-[var(--border-hairline)]"
              aria-label="Open admin menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-[var(--text-muted)] truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
