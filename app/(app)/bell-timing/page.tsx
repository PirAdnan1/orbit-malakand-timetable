'use client';
import React, { useEffect, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Btn, Chip } from '@/components/ui';
import { Select } from '@/components/bits';
const { tm, fmt, UKS, SCN, isComb } = E as any;
const ap = (m: number) => fmt(m) + (m % 1440 >= 720 ? ' PM' : ' AM');
const rng = (a: number, b: number) => `${fmt(a)} – ${ap(b)}`;
const ord = (n: number) => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10 < 4 ? n % 10 : 0]);
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const ukLabel = (u: string) => { const [s, w] = u.split('-'); return SCN[s] + ' Section' + (w === 'Combined' ? ' (Combined)' : ' · ' + w); };

function Time({ s, bell }: { s?: { s: number; e: number }; bell?: boolean }) {
  if (!s) return <td className="bt-c">–</td>;
  return <td className="bt-c"><b className="nw">{rng(s.s, s.e)}</b>{bell && <small className="nw">Bell {ap(s.e)}</small>}</td>;
}

function Unit({ uk }: { uk: string }) {
  const { S, isAdmin, act } = useStore();
  const saved = S.cfg[uk];
  const [c, setC] = useState<any>(clone(saved)); const [busy, setBusy] = useState(false);
  useEffect(() => setC(clone(saved)), [saved]);
  const a = c.asm || { on: false, min: 20 }, fa = c.fs.asm || { on: false, min: 20 };
  const def = { on: false, min: 20 };
  const dirty = JSON.stringify([a, fa]) !== JSON.stringify([saved.asm || def, saved.fs.asm || def]);
  const T = tm(uk, 0), F = tm(uk, 4), n = Math.max(T.slots.length, F.slots.length);
  async function save() { setBusy(true); const n2 = clone(saved); n2.asm = { on: !!a.on, min: +a.min || 20 }; n2.fs.asm = { on: !!fa.on, min: +fa.min || 20 }; await act('cfg.save', { uk, cfg: n2 }, { ok: 'Assembly saved. Period times were recalculated.' }); setBusy(false); }
  const upd = (k: 'asm' | 'fasm', v: any) => setC((o: any) => { const x = clone(o); if (k === 'asm') x.asm = { ...(x.asm || def), ...v }; else x.fs.asm = { ...(x.fs.asm || def), ...v }; return x; });
  const [sc, w] = uk.split('-');
  return (
    <>
      {isAdmin && (
        <div className="no-print mb-3 rounded-xl border border-line bg-surface p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Morning assembly</h3>
            <Btn variant="pri" sm disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save assembly'}</Btn></div>
          <div className="grid gap-2 sm:grid-cols-2">
            {([['asm', 'Monday to Saturday', a], ['fasm', 'Friday', fa]] as const).map(([k, l, v]) => (
              <div key={k} className="flex flex-wrap items-center gap-3 rounded-lg bg-surface2 px-3 py-2">
                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={!!v.on} onChange={(e) => upd(k, { on: e.target.checked })} />{l}: hold assembly</label>
                <label className="flex items-center gap-1.5 text-sm text-muted">for<input className="field !w-16" type="number" min={5} max={60} disabled={!v.on} value={v.min} onChange={(e) => upd(k, { min: e.target.value === '' ? '' : +e.target.value })} />minutes</label>
                {!v.on && <Chip>Skipped</Chip>}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">With assembly on, it takes the first minutes of the day and period 1 starts after it. Saving moves every period time of this timetable.</p>
        </div>
      )}
      <div className="bt">
        <div className="bt-head"><img src="/logo.jpg" alt="The Orbit School & College Malakand" /><div><h2>Bell Timing | {SCN[sc]} Section</h2><p>{w === 'Combined' ? 'Combined' : w} · Academic year {S.year}</p></div></div>
        <div className="overflow-x-auto"><table className="bt-t">
          <thead><tr><th>Lectures</th><th>Monday to Saturday</th><th>Friday only</th></tr></thead>
          <tbody>
            <tr className="bt-asm"><th>Morning Assembly</th>
              {T.asm ? <Time s={T.asm} /> : <td className="bt-c">Skipped</td>}
              {F.asm ? <Time s={F.asm} /> : <td className="bt-c">Skipped</td>}</tr>
            {Array.from({ length: n }, (_, i) => (
              <React.Fragment key={i}>
                {i === saved.after && <tr className="bt-brk"><th>Break Time</th><Time s={T.brk} /><Time s={F.slots.length > i ? F.brk : undefined} /></tr>}
                <tr><th>{ord(i + 1)} Period</th><Time s={T.slots[i]} bell /><Time s={F.slots[i]} bell /></tr>
              </React.Fragment>
            ))}
          </tbody>
        </table></div>
      </div>
    </>
  );
}

export default function BellTiming() {
  const { S } = useStore();
  const [uk, setUk] = useState<string>('school-Male');
  if (!S) return null;
  return (
    <>
      <style>{`
        .bt{background:#fff;color:#111;border:1px solid var(--line);border-radius:12px;padding:18px}
        .bt-head{display:flex;align-items:center;gap:14px;margin-bottom:14px}.bt-head img{height:54px}.bt-head h2{font-size:22px;font-weight:700;margin:0}.bt-head p{margin:2px 0 0;color:#555;font-size:13px}
        .bt-t{width:100%;border-collapse:collapse;font-size:14px}.bt-t th,.bt-t td{border:1px solid #cfd4d2;padding:8px 10px;text-align:center;background:#fff}
        .bt-t thead th{background:#f3f4f3;font-weight:700}.bt-t tbody th{font-weight:600;white-space:nowrap}
        .bt-c small{display:block;color:#666;font-size:11.5px;margin-top:2px}.nw{white-space:nowrap}
        .bt-asm th,.bt-asm td{background:#e8f1fb}.bt-brk th,.bt-brk td{background:#fff6cc}
        @page bell{size:A4 portrait;margin:0}
        @media print{.bt{page:bell;padding:14mm 14mm 12mm;border:0;border-radius:0;width:210mm;box-sizing:border-box}}
      `}</style>
      <PageHead title="Bell Timing" desc="When each period starts and ends, and when the bell rings. Pick a timetable to view or print.">
        <Btn icon="print" onClick={() => window.print()}>Print / PDF</Btn>
      </PageHead>
      <div className="no-print mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">Timetable
        <Select label="Timetable" value={uk} onChange={setUk} options={UKS.map((u: string) => [u, ukLabel(u)] as [string, string])} /></div>
      <Unit uk={uk} />
    </>
  );
}
