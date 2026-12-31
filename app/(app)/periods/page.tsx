'use client';
import { useEffect, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Btn, Tabs, Field } from '@/components/ui';
import { Card } from '@/components/bits';
const { UKS, ukName, tm, fmt, capacity, DAYS } = E as any;
const scOf = (uk: string) => uk.split('-')[0], wOf = (uk: string) => uk.split('-')[1];
const clone = (x: any) => JSON.parse(JSON.stringify(x));

function Timings({ T, after }: { T: any; after: number }) {
  return (
    <table className="tbl"><tbody>
      {T.slots.map((s: any, i: number) => (
        <>
          {i === after && <tr key={'b' + i}><td colSpan={2} className="!bg-surface2"><b>Break</b> · {fmt(T.brk.s)}–{fmt(T.brk.e)}</td></tr>}
          <tr key={i}><td>Period {i + 1}</td><td className="num">{fmt(s.s)}–{fmt(s.e)} <span className="text-muted">({s.d}m)</span></td></tr>
        </>
      ))}
    </tbody></table>
  );
}

export default function Periods() {
  const { S, isAdmin, act, toast } = useStore();
  const [uk, setUk] = useState('school-Male');
  const [c, setC] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (S) setC(clone(S.cfg[uk])); }, [S, uk]);
  if (!S || !c) return null;
  const dirty = JSON.stringify(c) !== JSON.stringify(S.cfg[uk]);
  const dis = !isAdmin;
  const num = (k: string, v: any) => setC((o: any) => ({ ...o, [k]: v === '' ? '' : +v }));
  const dur = (arr: 'durs' | 'fs', i: number, v: string) => setC((o: any) => { const n = clone(o); if (arr === 'durs') n.durs[i] = +v; else n.fs.durs[i] = +v; return n; });
  // draft timings preview using the saved engine state (shown for the saved bells)
  const T = tm(uk, 0), F = tm(uk, 4);
  const other = uk.replace(/Male$|Female$/, (m: string) => (m === 'Male' ? 'Female' : 'Male'));
  async function save() { setSaving(true); await act('cfg.save', { uk, cfg: c }, { ok: 'Bells saved.' }); setSaving(false); }
  const nF = Math.min(c.n, c.fri);
  return (
    <>
      <PageHead title="Periods & Breaks" desc="Each timetable (School or College, Male or Female) has its own bells. Every timing is calculated from these settings.">
        {isAdmin && <><Btn variant="ghost" disabled={!dirty} onClick={() => setC(clone(S.cfg[uk]))}>Discard changes</Btn><Btn variant="pri" icon="check" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save bells'}</Btn></>}
      </PageHead>
      <Tabs items={UKS.map((u: string) => [u, ukName(u)])} value={uk} onChange={setUk} />
      {dirty && <p className="mb-3 rounded-lg bg-warn-soft px-3 py-2 text-sm">You have unsaved changes. The timings on the right update after you save.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-base font-semibold">{ukName(uk)} bell schedule</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Starting time"><input className="field" type="time" disabled={dis} value={c.start} onChange={(e) => setC({ ...c, start: e.target.value })} /></Field>
            <Field label="Number of periods"><input className="field" type="number" min={4} max={8} disabled={dis} value={c.n} onChange={(e) => num('n', e.target.value)} /></Field>
            <Field label="Break after period"><input className="field" type="number" min={1} max={c.n - 1} disabled={dis} value={c.after} onChange={(e) => num('after', e.target.value)} /></Field>
            <Field label="Break duration (min)"><input className="field" type="number" min={5} max={90} disabled={dis} value={c.brk} onChange={(e) => num('brk', e.target.value)} /></Field>
            <Field label="Friday periods"><input className="field" type="number" min={1} max={c.n} disabled={dis} value={c.fri} onChange={(e) => num('fri', e.target.value)} /></Field>
          </div>
          <h3 className="mb-2 mt-4 text-base font-semibold">Period durations (minutes)</h3>
          <div className="flex flex-wrap gap-2.5">{c.durs.slice(0, c.n).map((d: number, i: number) => <label key={i} className="text-xs text-muted">P{i + 1}<input className="field !w-16" type="number" min={20} max={120} disabled={dis} value={d} onChange={(e) => dur('durs', i, e.target.value)} /></label>)}</div>
          <h3 className="mb-2 mt-4 text-base font-semibold">Working days</h3>
          <div className="flex flex-wrap gap-4">{DAYS.map((d: string, i: number) => <label key={d} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" disabled={dis} checked={!!c.days[i]} onChange={(e) => setC((o: any) => { const n = clone(o); n.days[i] = e.target.checked ? 1 : 0; return n; })} />{d}</label>)}</div>
          <p className="mt-3 text-sm text-muted">Changing bells moves nothing automatically. Check Clash Detection after a change.</p>
          {isAdmin && wOf(uk) !== 'Combined' && <Btn sm className="mt-2" icon="copy" onClick={async () => { await act('cfg.save', { uk: other, cfg: clone(S.cfg[uk]) }, { ok: 'Bells copied to ' + ukName(other) + '.' }); }}>Copy saved bells to {wOf(uk) === 'Male' ? 'Female' : 'Male'} {scOf(uk)}</Btn>}
        </Card>
        <Card>
          <h3 className="mb-2 text-base font-semibold">Calculated timings (all days except Friday)</h3>
          <Timings T={T} after={S.cfg[uk].after} />
          <p className="mt-2 text-sm text-muted">Friday runs {Math.min(S.cfg[uk].n, S.cfg[uk].fri)} periods. Weekly capacity: {capacity(uk)} periods per section.</p>
        </Card>
        <Card>
          <h3 className="mb-1 text-base font-semibold">{ukName(uk)} Friday schedule</h3>
          <p className="mb-3 text-sm text-muted">Friday has its own start time, break and period lengths. It runs {nF} periods (set above), with the break after period {c.after}.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Friday starting time"><input className="field" type="time" disabled={dis} value={c.fs.start} onChange={(e) => setC({ ...c, fs: { ...c.fs, start: e.target.value } })} /></Field>
            <Field label="Friday break duration (min)"><input className="field" type="number" min={5} max={90} disabled={dis} value={c.fs.brk} onChange={(e) => setC({ ...c, fs: { ...c.fs, brk: +e.target.value } })} /></Field>
          </div>
          <h3 className="mb-2 mt-4 text-base font-semibold">Friday period durations (minutes)</h3>
          <div className="flex flex-wrap gap-2.5">{Array.from({ length: nF }, (_, i) => <label key={i} className="text-xs text-muted">P{i + 1}<input className="field !w-16" type="number" min={15} max={120} disabled={dis} value={c.fs.durs[i] || 35} onChange={(e) => dur('fs', i, e.target.value)} /></label>)}</div>
          {isAdmin && <Btn sm className="mt-3" onClick={() => setC((o: any) => ({ ...o, fs: { start: o.start, brk: o.brk, durs: o.durs.slice() } }))}>Use the same bells as the other days</Btn>}
        </Card>
        <Card>
          <h3 className="mb-2 text-base font-semibold">Friday timings</h3>
          <Timings T={F} after={S.cfg[uk].after} />
        </Card>
      </div>
    </>
  );
}
