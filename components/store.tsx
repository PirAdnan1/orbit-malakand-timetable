'use client';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as E from '@/lib/engine';
import type { Session } from '@/lib/roles';

type Toast = { id: number; msg: string; kind: string };
type ActOpts = { ok?: string; quiet?: boolean };
type Store = {
  S: any; me: Session; V: any; loading: boolean; error: string; busy: boolean;
  act: (type: string, p?: any, o?: ActOpts) => Promise<any | null>;
  toast: (msg: string, kind?: string) => void;
  refresh: () => Promise<void>;
  isAdmin: boolean; canEditSec: (id: string) => boolean;
  pushUndo: (ids: string[]) => void; undo: () => Promise<void>; canUndo: boolean;
  ui: any; setUi: (patch: any) => void;
};
const Ctx = createContext<Store>(null as any);
export const useStore = () => useContext(Ctx);
const READ_ONLY = new Set(['tt.suggest', 'clash.alts', 'version.compare']);

export function StoreProvider({ me, children }: { me: Session; children: React.ReactNode }) {
  const [S, setS] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ui, setUiState] = useState<any>({});
  const [undoStack, setUndoStack] = useState<Record<string, string>[]>([]);
  const tid = useRef(0);

  // engine reads the same state object that React renders from
  const V = useMemo(() => { if (!S) return null; E.setState(S); return E.validateAll(); }, [S]);

  const toast = useCallback((msg: string, kind = '') => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      if (r.status === 401) { window.location.href = '/login'; return; }
      const j = await r.json();
      if (!j.ok) throw new Error(j.error);
      setS(j.state); setError('');
    } catch (e: any) { setError(e.message || 'Could not load data.'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const act = useCallback(async (type: string, p: any = {}, o: ActOpts = {}) => {
    setBusy(true);
    try {
      const r = await fetch('/api/act', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, payload: p }) });
      if (r.status === 401) { window.location.href = '/login'; return null; }
      const j = await r.json();
      if (!j.ok) { if (!o.quiet) toast(j.error || 'That did not work.', 'bad'); return { ...j, failed: true }; }
      if (!READ_ONLY.has(type) && j.state) setS(j.state);
      const m = o.ok ?? j.msg; if (m) toast(m, 'ok');
      return j;
    } catch { toast('Could not reach the server. Check your connection and try again.', 'bad'); return { ok: false, failed: true, error: 'network' }; }
    finally { setBusy(false); }
  }, [toast]);

  const isAdmin = me.role === 'admin';
  const canEditSec = useCallback((id: string) => isAdmin || (me.role === 'coord' && (!me.coordSections.length || me.coordSections.includes(id))), [isAdmin, me]);

  const pushUndo = useCallback((ids: string[]) => {
    if (!S) return;
    const snap: Record<string, string> = {};
    ids.forEach((id) => { if (S.tt[id]) snap[id] = JSON.stringify(S.tt[id]); });
    setUndoStack((u) => [...u.slice(-24), snap]);
  }, [S]);
  const undo = useCallback(async () => {
    const last = undoStack[undoStack.length - 1]; if (!last) return;
    const r = await act('tt.restore', { snaps: last }, { ok: 'Last change undone.' });
    if (r && !r.failed) setUndoStack((u) => u.slice(0, -1));
  }, [undoStack, act]);

  const value: Store = {
    S, me, V, loading, error, busy, act, toast, refresh, isAdmin, canEditSec, pushUndo, undo, canUndo: undoStack.length > 0,
    ui, setUi: (patch) => setUiState((u: any) => ({ ...u, ...patch })),
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="no-print fixed bottom-3 right-3 z-[60] grid w-[min(380px,calc(100%-24px))] gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-lg border-l-4 bg-ink px-3.5 py-2.5 text-sm text-bg shadow-card ${t.kind === 'bad' ? 'border-bad' : t.kind === 'ok' ? 'border-accent' : 'border-blue'}`}>{t.msg}</div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
