'use client';
import { useState } from 'react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) window.location.href = '/'; else { setErr(j.error || 'Could not sign in.'); setBusy(false); }
  }
  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 shadow-card">
        <div className="flex items-center gap-3">
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="8" fill="#f6cf3a" /><ellipse cx="20" cy="20" rx="18" ry="7" fill="none" stroke="#1b7a46" strokeWidth="2.4" transform="rotate(-25 20 20)" /><circle cx="33" cy="12" r="3" fill="#1b7a46" /></svg>
          <div><h1 className="text-xl font-bold leading-tight">Orbit Timetable</h1><p className="text-xs text-muted">The Orbit School & College Malakand</p></div>
        </div>
        <label className="label">Email<input className="field" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="label">Password<input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <button className="btn btn-pri w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
