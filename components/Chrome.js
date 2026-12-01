'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';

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
      <Link href="/" className="brand">
        <img src="/logo.svg" alt="" width={28} height={28} style={{ borderRadius: 8, display: 'block' }} />
        <span>Simulations<span className="brand-accent">GH</span></span>
      </Link>
      <nav>
        {user && <Link href="/simulations" className="nav-link">Simulations</Link>}
        {user && (user.role === 'CREATOR' || user.role === 'ADMIN') && (
          <Link href="/creator" className="nav-link">Creator</Link>
        )}
        {user?.role === 'ADMIN' && <Link href="/admin" className="nav-link">Admin</Link>}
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

// Everyone must sign in to use the platform. Optionally restrict by role.
export function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [loading, user, router]);
  if (loading || !user) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#64748b', fontSize: 14 }}>
      Loading…
    </div>
  );
  if (roles && !roles.includes(user.role)) return <p className="pad">You do not have access to this page.</p>;
  return children;
}
