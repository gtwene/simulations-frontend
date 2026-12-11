'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [resetPath, setResetPath] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setResetPath('');
    setBusy(true);
    try {
      const d = await api('/auth/forgot-password', { method: 'POST', body: { email } });
      setMsg(d.message || 'Password reset link ready.');
      if (d.resetPath) setResetPath(d.resetPath);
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
          <Link href="/login" className="auth-help-pill">Back to Sign In</Link>
        </header>

        <div className="auth-grid">
          <div className="auth-copy">
            <h1 className="auth-heading">
              Reset Your
              <br />
              Password.
            </h1>
            <div className="auth-rule" aria-hidden="true" />
            <p className="auth-sub">
              Enter the email address associated with your account to generate a secure 15-minute password reset link.
            </p>
          </div>

          <form className="auth-glass-card" onSubmit={submit}>
            <h2 className="auth-card-title">Forgot Password</h2>
            <p className="auth-card-sub">We&apos;ll prepare a secure reset link for your account.</p>
            <div className="auth-card-divider" />

            <label className="auth-label" htmlFor="fp-email">Email Address</label>
            <div className="auth-field">
              <span className="auth-field-ico" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </span>
              <input
                id="fp-email"
                type="email"
                required
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-input"
              />
            </div>

            {err && <p className="auth-err">{err}</p>}
            {msg && <p className="auth-ok">{msg}</p>}

            {resetPath ? (
              <Link href={resetPath} className="auth-google-btn" style={{ marginTop: 16 }}>
                Continue to Reset Password →
              </Link>
            ) : (
              <button type="submit" className="auth-submit-btn" disabled={busy}>
                {busy ? 'Generating link…' : 'Send Reset Link'}
              </button>
            )}

            <p className="auth-switch">
              Remembered your password?{' '}
              <Link href="/login"><strong>Sign In</strong></Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
