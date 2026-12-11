'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function ResetPassword() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token') || '';
    setToken(t);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (password.length < 8) {
      setErr('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setErr('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password } });
      router.push('/login?reset=1');
    } catch (e2) {
      setErr(e2.message);
    }
    setBusy(false);
  };

  return (
    <div className="auth-screen">
      <video className="auth-video" autoPlay loop muted playsInline preload="metadata" aria-hidden="true">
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
          <Link href="/login" className="auth-help-pill">Sign In</Link>
        </header>

        <div className="auth-grid">
          <div className="auth-copy">
            <h1 className="auth-heading">
              Choose a New
              <br />
              Password.
            </h1>
            <div className="auth-rule" aria-hidden="true" />
            <p className="auth-sub">
              Pick a strong password with at least 8 characters to secure your Baobab Simulations account.
            </p>
          </div>

          <form className="auth-glass-card" onSubmit={submit}>
            <h2 className="auth-card-title">Set New Password</h2>
            <p className="auth-card-sub">Enter and confirm your new password below.</p>
            <div className="auth-card-divider" />

            <label className="auth-label" htmlFor="rp-pw">New Password (8+ characters)</label>
            <div className="auth-field">
              <span className="auth-field-ico" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                id="rp-pw"
                type={showPw ? 'text' : 'password'}
                minLength={8}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            <label className="auth-label" htmlFor="rp-confirm">Confirm New Password</label>
            <div className="auth-field">
              <span className="auth-field-ico" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                id="rp-confirm"
                type={showPw ? 'text' : 'password'}
                minLength={8}
                required
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="auth-input"
              />
            </div>

            {err && <p className="auth-err">{err}</p>}

            <button type="submit" className="auth-submit-btn" disabled={busy || !token}>
              {busy ? 'Updating…' : 'Update Password'}
            </button>

            <p className="auth-switch">
              Need a new link?{' '}
              <Link href="/forgot-password"><strong>Request Reset</strong></Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
