'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { ThemeToggle } from '@/lib/theme';

const isFullScreenRoute = (pathname = '') =>
  pathname === '/' ||
  pathname.startsWith('/simulations') ||
  pathname === '/creator' ||
  pathname === '/admin' ||
  pathname === '/login' ||
  pathname === '/signup' ||
  pathname === '/forgot-password' ||
  pathname === '/reset-password';

export function Nav() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  if (isFullScreenRoute(pathname)) return null;

  return (
    <header className="nav">
      <Link href="/" className="brand" aria-label="Baobab Simulations">
        <img
          src="/baobab-logo.png"
          alt="Baobab Simulations — Intellectually Curious!"
          style={{ height: 34, width: 'auto', display: 'block', background: 'rgba(255,255,255,0.95)', padding: '3px 8px', borderRadius: 8 }}
        />
      </Link>
      <nav>
        {user && <Link href="/simulations" className="nav-link">Simulations</Link>}
        {user && (user.role === 'CREATOR' || user.role === 'ADMIN') && (
          <Link href="/creator" className="nav-link">Creator</Link>
        )}
        {user?.role === 'ADMIN' && <Link href="/admin" className="nav-link">Admin</Link>}
        <ThemeToggle />
        {user ? (
          <button className="btn ghost" onClick={logout}>Sign out</button>
        ) : (
          <>
            <Link href="/login" className="btn ghost">Log in</Link>
            <Link href="/signup" className="btn">Get started</Link>
          </>
        )}
      </nav>
    </header>
  );
}

export function LoadingScreen({ label = 'Loading', fullScreen = false }) {
  return (
    <div className={`sgh-loader-wrap ${fullScreen ? 'is-full' : ''}`} role="status" aria-live="polite">
      <div className="sgh-spinner-ring" aria-hidden="true" />
      <div className="sgh-loader-text">
        <span>{label}</span>
        <span className="sgh-loader-dots" aria-hidden="true">
          <i /><i /><i />
        </span>
      </div>
    </div>
  );
}

// Everyone must sign in to use the platform. Optionally restrict by role.
export function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  if (loading || !user) return <LoadingScreen fullScreen />;
  if (roles && !roles.includes(user.role)) return <p className="pad">You do not have access to this page.</p>;
  return children;
}
