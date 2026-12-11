'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { ThemeToggle } from '@/lib/theme';

function KpiValue({ value }) {
  const target = Number(value);
  const numeric = Number.isFinite(target) && String(value).trim() !== '';
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!numeric) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 900);
      setShown(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, numeric]);
  return <>{numeric ? shown : value}</>;
}

const getInitials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || 'U';

export default function DashboardShell({
  title,
  subtitle,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search…',
  headerActions,
  kpis = [],
  sideNavItems,
  children
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const defaultNav = [
    { href: '/', label: 'Home', icon: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z' },
    { href: '/simulations', label: 'Simulations', icon: 'M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z' },
    ...(user?.role === 'CREATOR' || user?.role === 'ADMIN'
      ? [{ href: '/creator', label: 'Lecturer', icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z' }]
      : []),
    ...(user?.role === 'ADMIN'
      ? [{ href: '/admin', label: 'Admin', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.5-2-3.4-2.4 1a7.4 7.4 0 0 0-2-.9L14.5 3h-5l-.4 3a7.4 7.4 0 0 0-2 .9l-2.4-1-2 3.4 2 1.5a7.4 7.4 0 0 0 0 2.4l-2 1.5 2 3.4 2.4-1a7.4 7.4 0 0 0 2 .9l.4 3h5l.4-3a7.4 7.4 0 0 0 2-.9l2.4 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z' }]
      : [])
  ];

  const navItems = sideNavItems || defaultNav;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (user?.name || 'there').split(/\s+/)[0];
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className={`min-shell ${sidebarOpen ? 'has-sidebar' : 'no-sidebar'}`}>
      {/* Clean White Collapsible Sidebar */}
      {sidebarOpen && (
        <aside className="min-sidebar" aria-label="Workspace Navigation">
          <div className="min-sidebar-top">
            <Link href="/" className="min-brand" aria-label="Baobab Simulations">
              <img
                src="/baobab-logo.png"
                alt="Baobab Simulations — Intellectually Curious!"
                style={{ height: 34, width: 'auto', display: 'block', background: 'rgba(255,255,255,0.95)', padding: '3px 8px', borderRadius: 8 }}
              />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="min-icon-btn"
              title="Hide sidebar"
              aria-label="Hide sidebar"
            >
              ✕
            </button>
          </div>

          <nav className="min-nav">
            {navItems.map((item, idx) => {
              const active = item.active !== undefined ? item.active : pathname === item.href;
              const inner = (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon} />
                  </svg>
                  <span>{item.label}</span>
                </>
              );
              if (item.onClick) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={item.onClick}
                    className={`min-nav-item ${active ? 'is-active' : ''}`}
                  >
                    {inner}
                  </button>
                );
              }
              return (
                <Link
                  key={item.href || idx}
                  href={item.href}
                  className={`min-nav-item ${active ? 'is-active' : ''}`}
                >
                  {inner}
                </Link>
              );
            })}
          </nav>

          <div className="min-sidebar-foot">
            <div className="min-user-row">
              <span className="min-avatar">{getInitials(user?.name)}</span>
              <div className="min-user-meta">
                <div className="min-user-name">{user?.name || 'User'}</div>
                <div className="min-user-role">{user?.role}</div>
              </div>
            </div>
            <button type="button" onClick={logout} className="min-logout-btn">
              Sign out
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <div className="min-workspace">
        <header className="min-topbar">
          <div className="min-topbar-left">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="min-icon-btn"
                title="Show sidebar"
                aria-label="Show sidebar"
              >
                ☰
              </button>
            )}
            <div className="min-title-wrap">
              <h1 className="min-page-title">{title}</h1>
              {subtitle && <p className="min-page-sub">{subtitle}</p>}
            </div>
          </div>

          <div className="min-topbar-right">
            {onSearchChange && (
              <div className="min-search-wrap">
                <span className="min-search-ico" aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="min-search-input"
                />
              </div>
            )}
            <ThemeToggle />
            {headerActions && <div className="row">{headerActions}</div>}
          </div>
        </header>

        <main className="min-content">
          {/* Welcome banner (dashboards only) */}
          {kpis.length > 0 && (
          <div className="min-welcome">
            <div>
              <span className="min-welcome-date">{today}</span>
              <h2>{greeting}, {firstName} 👋</h2>
              <p>
                {user?.role === 'ADMIN'
                  ? 'Oversee approvals, timers and platform settings from one place.'
                  : user?.role === 'CREATOR'
                  ? 'Build simulations, review submissions and grade your students.'
                  : 'Pick up where you left off, or start a fresh practice attempt.'}
              </p>
            </div>
            <div className="min-welcome-art" aria-hidden="true">
              <i /><i /><i />
            </div>
          </div>
          )}

          {/* Stat Cards */}
          {kpis.length > 0 && (
            <div className="min-kpi-grid">
              {kpis.map((k, idx) => (
                <div
                  key={idx}
                  className="min-kpi-card"
                  style={{ '--kc': k.color || '#1b4d2e', '--kb': k.bg || '#ecfdf5', '--i': `${idx * 80}ms` }}
                >
                  <div className="min-kpi-top">
                    <span className="min-kpi-ico" aria-hidden="true">{k.icon || '•'}</span>
                    {k.badge && <span className="min-kpi-pill">{k.badge}</span>}
                  </div>
                  <div className="min-kpi-val"><KpiValue value={k.value} /></div>
                  <span className="min-kpi-label">{k.label}</span>
                  {k.foot && <div className="min-kpi-foot">{k.foot}</div>}
                  <span className="min-kpi-spark" aria-hidden="true"><i /><i /><i /><i /><i /></span>
                </div>
              ))}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
