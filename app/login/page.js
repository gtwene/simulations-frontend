'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const u = await login(f.email, f.password);
      router.push(u.role === 'ADMIN' ? '/admin' : u.role === 'CREATOR' ? '/creator' : '/simulations');
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  return (
    <form className="card" style={{ maxWidth: 420, margin: '30px auto' }} onSubmit={submit}>
      <h2>Sign in</h2>
      <label>Email</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <label>Password</label><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      {err && <p className="err">{err}</p>}
      <p><button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></p>
      <p className="muted">New here? <Link href="/signup"><b>Create an account</b></Link></p>
    </form>
  );
}
