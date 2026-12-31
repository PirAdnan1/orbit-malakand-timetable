'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Icon } from './icons';
import { NAV } from './nav';
import { useStore } from './store';
import { ROLE_NAMES, ROLE_PAGES } from '@/lib/roles';
import { fmtAt } from '@/lib/helpers';
import { cx, Btn } from './ui';

export function Shell({ children }: { children: React.ReactNode }) {
  const { S, me, loading, error, V, act, refresh } = useStore();
  const path = usePathname() || '/';
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const pages = ROLE_PAGES[me.role];
  const can = (k: string) => pages === '*' || pages.includes(k);
  const cur = path.split('/')[1] || '';
  const notes = (S?.notes || []).filter((n: any) => n.teachers === '*' || me.role !== 'teacher' || (Array.isArray(n.teachers) && n.teachers.includes(me.teacherId)));
  const hardN = V ? V.hard.length : 0;
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }

  return (
    <div className="app-shell grid min-h-screen md:grid-cols-[230px_minmax(0,1fr)]">
      {open && <div className="no-print fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setOpen(false)} />}
      <aside aria-label="Main navigation" className={cx('no-print fixed left-0 top-0 z-50 h-screen w-[250px] overflow-y-auto bg-rail px-3 pb-6 pt-4 text-rail-ink transition-transform md:sticky md:z-auto md:w-auto md:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex items-center gap-2.5 px-1.5 pb-4 pt-1">
          <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="8" fill="#f6cf3a" /><ellipse cx="20" cy="20" rx="18" ry="7" fill="none" stroke="#fff" strokeWidth="2.4" transform="rotate(-25 20 20)" /><circle cx="33" cy="12" r="3" fill="#7fd0a0" /></svg>
          <div><b className="block font-display text-base leading-tight">Orbit Timetable</b><small className="text-[11px] text-rail-dim">School & College Malakand</small></div>
        </div>
        {NAV.map(([g, items]) => {
          const vis = items.filter(([k]) => can(k)); if (!vis.length) return null;
          return (
            <div key={g}>
              <div className="px-2 pb-1 pt-3.5 text-[10.5px] uppercase tracking-[.09em] text-rail-dim">{g}</div>
              {vis.map(([k, l, ic]) => (
                <Link key={k} href={'/' + k} onClick={() => setOpen(false)} aria-current={cur === k ? 'page' : undefined}
                  className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm hover:bg-rail-act', cur === k && 'bg-rail-act font-semibold shadow-[inset_3px_0_0_var(--yellow)]')}>
                  <Icon n={ic} />{l}
                  {k === 'clashes' && hardN > 0 && <span className="ml-auto rounded-full bg-bad px-1.5 text-[11px] text-white">{hardN}</span>}
                </Link>
              ))}
            </div>
          );
        })}
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex flex-wrap items-center gap-2.5 border-b border-line bg-surface px-3 py-2 sm:px-4">
          <button className="btn btn-sm md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Icon n="menu" /></button>
          <b className="hidden font-display text-[15px] sm:block">{NAV.flatMap((g) => g[1]).find((x) => x[0] === cur)?.[1] || 'Orbit Timetable'}</b>
          <div className="flex-1" />
          <span className="hidden text-xs text-muted sm:inline">Year</span>
          <span className="chip">{S?.year || '…'}</span>
          <div className="relative">
            <button className="btn btn-sm relative" onClick={() => setBell((b) => !b)} aria-label="Notifications" aria-expanded={bell}>
              <Icon n="bell" />{notes.length > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-bad px-1.5 text-[10px] text-white">{Math.min(notes.length, 99)}</span>}
            </button>
            {bell && (
              <div className="absolute right-0 top-11 z-40 max-h-[70vh] w-[min(380px,92vw)] overflow-auto rounded-xl border border-line bg-surface shadow-card">
                <div className="border-b border-line px-3.5 py-2.5 font-semibold">Notifications</div>
                {notes.length === 0 && <div className="p-4 text-sm text-muted">No notifications.</div>}
                {notes.slice(0, 30).map((n: any) => (
                  <div key={n.id} className="border-b border-line px-3.5 py-2.5 last:border-b-0">
                    <div className="flex items-center gap-2"><span className={cx('chip', n.kind === 'clash' ? 'chip-bad' : n.kind === 'ok' ? 'chip-ok' : 'chip-info')}>{n.kind === 'clash' ? 'Clash' : n.kind === 'ok' ? 'Done' : 'Change'}</span><b className="text-sm">{n.title}</b></div>
                    <div className="mt-0.5 text-sm">{n.body}</div><small className="text-muted">{fmtAt(n.at)}</small>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 border-l border-line pl-2.5">
            <div className="hidden text-right leading-tight sm:block"><div className="text-[13px] font-semibold">{me.name}</div><div className="text-[11px] text-muted">{ROLE_NAMES[me.role]}</div></div>
            <Btn sm icon="logout" onClick={logout}>Sign out</Btn>
          </div>
        </header>
        <main className="app-main mx-auto w-full max-w-[1320px] px-3 pb-16 pt-5 sm:px-5">
          {loading && <div className="card text-muted">Loading timetable data…</div>}
          {error && <div className="card"><p className="text-bad">{error}</p><Btn className="mt-2" onClick={refresh}>Try again</Btn></div>}
          {S && (can(cur) || cur === '' ? children : <div className="card">Your role ({ROLE_NAMES[me.role]}) cannot open this page. <Link className="underline" href={'/' + (pages === '*' ? 'dashboard' : pages[0])}>Go to {pages === '*' ? 'Dashboard' : pages[0]}</Link>.</div>)}
        </main>
      </div>
    </div>
  );
}
