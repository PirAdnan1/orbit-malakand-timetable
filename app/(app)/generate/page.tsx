'use client';
import { useEffect, useMemo, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, Confirm } from '@/components/ui';
import { Card } from '@/components/bits';
import Link from 'next/link';
const { secsOf, secLabel, cellsOf, slotDemand, capacity, ukName } = E as any;
const MODES: [string, string, string][] = [
  ['full', 'Generate complete timetable', 'Place every period for the selected sections from scratch. Locked periods stay.'],
  ['regen', 'Regenerate selected classes', 'Only the ticked sections change. Other sections and locked periods stay as they are.'],
  ['opt', 'Optimize existing timetable', 'Keeps current placements and only swaps periods to improve workload and spread.'],
];

export default function Generate() {
  const { S, isAdmin, act, pushUndo, busy, ui, setUi } = useStore();
  const [scope, setScope] = useState('school'); const [wing, setWing] = useState('Male'); const [mode, setMode] = useState('full');
  const [sel, setSel] = useState<Record<string, boolean>>({}); const [confirm, setConfirm] = useState(false);
  const out = ui.genOut;
  const uk = E.gUK(scope, wing);
  const ss = useMemo(() => (S ? secsOf(uk) : []), [S, uk]);
  useEffect(() => { setSel((o) => { const n = { ...o }; ss.forEach((s: any) => { if (n[s.id] === undefined) n[s.id] = true; }); return n; }); }, [ss]);
  if (!S) return null;
  const chosen = ss.filter((s: any) => sel[s.id]);
  const lockedOf = (id: string) => S.tt[id].flat().filter((e: any) => e && e.lock).length;
  const issues: string[] = [];
  chosen.forEach((s: any) => { const n = slotDemand(s.id), c = capacity(s.uk); if (n > c) issues.push(`${secLabel(s)} needs ${n} periods but only ${c} exist per week.`); if (!S.reqs.some((r: any) => r.sec === s.id)) issues.push(`${secLabel(s)} has no subject requirements.`); });
  S.teachers.forEach((t: any) => { const d = S.reqs.filter((r: any) => r.t === t.id).reduce((a: number, r: any) => a + r.per, 0); if (d > t.maxWeek) issues.push(`${t.name} is assigned ${d} periods; weekly maximum is ${t.maxWeek}.`); });
  const needConfirm = ['Approved', 'Published'].includes(S.status[uk]);

  async function run(confirmed: boolean) {
    const ids = chosen.map((s: any) => s.id);
    pushUndo(ids);
    const r = await act('gen.run', { scope, wing, mode, ids, confirm: confirmed }, { quiet: true });
    if (r?.failed) { if (r.error === 'CONFIRM') setConfirm(true); else setUi({ genOut: { error: r.error } }); return; }
    setUi({ genOut: r.result });
  }
  return (
    <>
      <PageHead title="Timetable Generator" desc="Constraint-based scheduling. Teachers and labs are checked across School, College, Primary and Early together." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-2 text-base font-semibold">1. Choose what to generate</h3>
          <div className="flex flex-wrap items-center gap-3">
            {['school', 'college', 'primary', 'early'].map((x) => <label key={x} className="flex items-center gap-2 text-sm"><input type="radio" name="gs" className="h-4 w-4 accent-[var(--accent)]" checked={scope === x} onChange={() => setScope(x)} />{E.SCN[x]}</label>)}
            {!E.isComb(uk) && <label className="flex items-center gap-2 text-sm text-muted">Section
              <select className="field !w-auto" aria-label="Male or Female section" value={wing} onChange={(e) => setWing(e.target.value)}><option>Male</option><option>Female</option></select></label>}
            <Chip>Year {S.year}</Chip>
          </div>
          <h3 className="mb-2 mt-4 text-base font-semibold">2. Mode</h3>
          <div className="grid gap-2">
            {MODES.map(([k, l, d]) => (
              <label key={k} className="grid cursor-pointer grid-cols-[auto_1fr] gap-2.5 rounded-lg border border-line p-2.5 has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                <input type="radio" name="gm" className="mt-1 h-4 w-4 accent-[var(--accent)]" checked={mode === k} onChange={() => setMode(k)} /><span><b className="text-sm">{l}</b><br /><span className="text-sm text-muted">{d}</span></span>
              </label>
            ))}
          </div>
          <h3 className="mb-2 mt-4 text-base font-semibold">3. Sections</h3>
          <div className="mb-2 flex gap-2"><Btn sm onClick={() => setSel(Object.fromEntries(ss.map((s: any) => [s.id, true])))}>Select all</Btn><Btn sm onClick={() => setSel(Object.fromEntries(ss.map((s: any) => [s.id, false])))}>Select none</Btn></div>
          <div className="flex flex-wrap gap-2">
            {ss.map((s: any) => <label key={s.id} className="chip cursor-pointer !px-2.5 !py-1.5"><input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={!!sel[s.id]} onChange={(e) => setSel({ ...sel, [s.id]: e.target.checked })} />{secLabel(s)}</label>)}
          </div>
        </Card>
        <Card>
          <h3 className="mb-2 text-base font-semibold">What will be affected</h3>
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Section</th><th className="num">Now</th><th className="num">Locked</th><th className="num">Replaced</th></tr></thead><tbody>
            {chosen.map((s: any) => { const f = cellsOf(s.id), l = lockedOf(s.id); return <tr key={s.id}><td>{secLabel(s)}</td><td className="num">{f}</td><td className="num">{l}</td><td className="num">{mode === 'opt' ? '0 (swaps only)' : f - l}</td></tr>; })}
            {!chosen.length && <tr><td colSpan={4} className="text-muted">Select a section.</td></tr>}
          </tbody></table></div>
          {needConfirm && <p className="mt-2 text-sm"><Chip tone="warn">{S.status[uk]} timetable</Chip> You will be asked to confirm before it is replaced.</p>}
          <div className="mt-3">{issues.length ? issues.map((i) => <p key={i} className="mb-1 text-sm"><Chip tone="bad">Check</Chip> {i}</p>) : <p className="text-sm"><Chip tone="ok">Ready</Chip> Teacher assignments, subject requirements and bells look consistent.</p>}</div>
          <Btn variant="pri" icon="wand" className="mt-4" disabled={!chosen.length || !isAdmin || busy} onClick={() => (needConfirm ? setConfirm(true) : run(false))}>{busy ? 'Working…' : 'Generate timetable'}</Btn>
          {!isAdmin && <p className="mt-2 text-sm text-muted">Only Super Admin can generate.</p>}
        </Card>
      </div>
      {out && (
        <Card className="mt-4">
          <h3 className="mb-2 text-base font-semibold">Result</h3>
          {out.error ? <p className="text-bad">{out.error}</p> : <>
            {out.mode === 'opt' ? <p><Chip tone="ok">Optimized</Chip> Quality penalty {out.before} → <b>{out.after}</b> using {out.moves} swaps. No hard rule was broken by any swap.</p>
              : out.unplaced ? <><p><Chip tone="bad">{out.unplaced} periods unplaced</Chip> The timetable cannot be completed with the current constraints. It stays as a draft and cannot be approved.</p>
                <ul className="mt-2 list-disc pl-5 text-sm">{out.failed.map((f: any) => <li key={f.sec + f.sub}>{f.sec} · {f.sub}: {f.why}</li>)}</ul>
                <p className="mt-1 text-sm text-muted">Try relaxing teacher availability, raising weekly limits, or adding a second teacher.</p></>
                : <p><Chip tone="ok">Complete</Chip> {out.placed} placements made across {out.nsec} section{out.nsec > 1 ? 's' : ''} in {out.ms} ms. Every required weekly period is placed.</p>}
            <p className="mt-2 text-sm">{out.hard ? <><Chip tone="bad">{out.hard} hard issues</Chip> <Link className="underline" href="/clashes">Open Clash Detection</Link> to resolve them.</> : <Chip tone="ok">Validation passed: no hard conflicts</Chip>} <Chip tone="warn">{out.soft} soft warnings</Chip></p>
          </>}
        </Card>
      )}
      {confirm && <Confirm title="Replace approved timetable?" danger ok="Generate and replace" onClose={() => setConfirm(false)} onOk={async () => { setConfirm(false); await run(true); }}>
        The {ukName(uk)} timetable is <b>{S.status[uk]}</b>. Generating replaces the selected sections and moves it back to <b>Under Review</b>. A version of the result is saved so you can restore earlier ones from Approval &amp; Versions.</Confirm>}
    </>
  );
}
