'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';

export default function Signup() {
  const { signup } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', password: '', wantsToCreate: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('creator')) setF((p) => ({ ...p, wantsToCreate: true }));
  }, []);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const u = await signup(f);
      router.push(u.role === 'CREATOR' ? '/creator' : '/simulations');
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <form className="card" style={{ maxWidth: 440, margin: '30px auto' }} onSubmit={submit}>
      <h2>Create your account</h2>
      <label>Full name</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <label>Email</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <label>Password (8+ characters)</label><input type="password" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
        <input type="checkbox" style={{ width: 'auto' }} checked={f.wantsToCreate} onChange={(e) => setF({ ...f, wantsToCreate: e.target.checked })} />
        I am a lecturer/expert and want to create simulations
      </label>
      {f.wantsToCreate && <p className="muted">Creator accounts are reviewed by the admin before you can publish.</p>}
      {err && <p className="err">{err}</p>}
      <p><button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button></p>
      <p className="muted">Already registered? <Link href="/login"><b>Sign in</b></Link></p>
    </form>
  );
}
