'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';

export default function Login() {
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '' });
  const [rememberMe, setRememberMe] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem('sgh_remember_email');
    if (saved) {
      setF((p) => ({ ...p, email: saved }));
      setRememberMe(true);
    }
    if (new URLSearchParams(window.location.search).get('reset') === '1') {
      setInfo('Password updated successfully. Please sign in with your new password.');
    }
  }, []);

  const redirectUser = (u) => {
    router.push(u.role === 'ADMIN' ? '/admin' : u.role === 'CREATOR' ? '/creator' : '/simulations');
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    setBusy(true);
    try {
      const u = await login(f.email, f.password, rememberMe);
      redirectUser(u);
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  };

  const handleGoogle = async () => {
    setErr('');
    setInfo('');
    setBusy(true);
    try {
      const u = await loginWithGoogle();
      redirectUser(u);
    } catch (e2) {
      if (e2?.code !== 'auth/popup-closed-by-user') {
        setErr(e2.message || 'Google sign-in failed.');
      }
    }
    setBusy(false);
  };

  return (
    <div className="auth-screen">
      <video
        className="auth-video"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
      >
        <source src="/simulation-vid1.mp4" type="video/mp4" />
      </video>
      <div className="auth-scrim" aria-hidden="true" />

      <div className="auth-container">
        <header className="auth-top">
          <Link href="/" className="auth-brand" aria-label="Baobab Simulations">
            <img
              src="/baobab-logo.png"
              alt="Baobab Simulations — Intellectually Curious!"
              style={{ height: 38, width: 'auto', display: 'block', background: 'rgba(255,255,255,0.95)', padding: '4px 10px', borderRadius: 10 }}
            />
          </Link>
          <Link href="/" className="auth-help-pill">
            Home
          </Link>
        </header>

        <div className="auth-grid">
          <div className="auth-copy">
            <h1 className="auth-heading">
              Turn Complexity
              <br />
              Into Clarity.
            </h1>
            <div className="auth-rule" aria-hidden="true" />
            <p className="auth-sub">
              Work through real business, marketing, and finance case studies on a digital examination sheet — and build genuine analytical confidence.
            </p>
          </div>

          <form className="auth-glass-card" onSubmit={submit}>
            <h2 className="auth-card-title">Welcome Back</h2>
            <p className="auth-card-sub">Sign in to access your workspace.</p>
            <div className="auth-card-divider" />

            {info && <p className="auth-ok">{info}</p>}

            <label className="auth-label" htmlFor="login-email">Email Address</label>
            <div className="auth-field">
              <span className="auth-field-ico" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              <input
                id="login-email"
                type="email"
                required
                placeholder="name@university.edu"
                value={f.email}
                onChange={(e) => setF({ ...f, email: e.target.value })}
                className="auth-input"
              />
            </div>

            <div className="auth-label-row">
              <label className="auth-label" htmlFor="login-password" style={{ margin: 0 }}>
                Password
              </label>
              <Link href="/forgot-password" className="auth-forgot-link">
                Forgot Password?
              </Link>
            </div>
            <div className="auth-field">
              <span className="auth-field-ico" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                id="login-password"
                type={showPw ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={f.password}
                onChange={(e) => setF({ ...f, password: e.target.value })}
                className="auth-input"
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? '🙈' : '👁'}
              </button>
            </div>

            <label className="auth-checkbox-row">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me for 30 days</span>
            </label>

            {err && <p className="auth-err">{err}</p>}

            <button type="submit" className="auth-submit-btn" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign In'}
            </button>

            <div className="auth-or-row">
              <span />
              <span>OR CONTINUE WITH</span>
              <span />
            </div>

            <button
              type="button"
              className="auth-google-btn"
              disabled={busy}
              onClick={handleGoogle}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
                <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.7-4.9 6.8-4.9z" />
              </svg>
              <span>Continue with Google →</span>
            </button>

            <p className="auth-switch">
              Don&apos;t have an account?{' '}
              <Link href="/signup">
                <strong>Create Account</strong>
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
