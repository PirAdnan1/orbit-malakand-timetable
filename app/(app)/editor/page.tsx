'use client';
import { useEffect, useMemo, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, Segmented, Confirm, Modal, Field } from '@/components/ui';
import { Card, Select, SearchSelect } from '@/components/bits';
import { Legend, TTGrid, DayMatrix, Sel } from '@/components/grid';
const { UKS, secsOf, SEC, SUB, TCH, DAYS, secBase, secLabel, ents, placedOf, clusterOf, ukName } = E as any;
const edLabel = (s: any) => E.SCN[s.scope] + ' · ' + secBase(s);

export default function Editor() {
  const { S, V, canEditSec, act, pushUndo, undo, canUndo, toast } = useStore();
  const [W, setW] = useState('Male'); const [edM, setEdM] = useState(''); const [edF, setEdF] = useState(''); const [edP, setEdP] = useState(''); const [edE, setEdE] = useState('');
  const [allUk, setAllUk] = useState(''); const [allDay, setAllDay] = useState(0); const [allView, setAllView] = useState('day'); const [busyAll, setBusyAll] = useState(false);
  const [sel, setSel] = useState<Sel>(null); const [sugg, setSugg] = useState<any[] | null>(null); const [conf, setConf] = useState<any>(null); const [addp, setAddp] = useState(false);
  const M = useMemo(() => (S ? S.sections.filter((s: any) => s.wing === 'Male' && canEditSec(s.id)) : []), [S, canEditSec]);
  const F = useMemo(() => (S ? S.sections.filter((s: any) => s.wing === 'Female' && canEditSec(s.id)) : []), [S, canEditSec]);
  const P = useMemo(() => (S ? S.sections.filter((s: any) => s.scope === 'primary' && canEditSec(s.id)) : []), [S, canEditSec]);
  const Er = useMemo(() => (S ? S.sections.filter((s: any) => s.scope === 'early' && canEditSec(s.id)) : []), [S, canEditSec]);
  useEffect(() => { if (M.length && !M.some((s: any) => s.id === edM)) setEdM(M[0].id); if (F.length && !F.some((s: any) => s.id === edF)) setEdF(F[0].id); if (P.length && !P.some((s: any) => s.id === edP)) setEdP(P[0].id); if (Er.length && !Er.some((s: any) => s.id === edE)) setEdE(Er[0].id); }, [M, F, P, Er, edM, edF, edP, edE]);
  if (!S || !V) return null;
  if (!M.length && !F.length && !P.length && !Er.length) return <Card>No sections to edit yet. Add classes and sections first, then generate the timetable.</Card>;
  const has: any = { Male: M.length, Female: F.length, Both: M.length && F.length, primary: P.length, early: Er.length };
  const okU = (UKS as string[]).filter((u) => secsOf(u).some((s: any) => canEditSec(s.id)));
  const uk = okU.includes(allUk) ? allUk : okU[0] || '';
  const Wv = W === 'all' ? 'all' : has[W] ? W : ['Male', 'Female', 'primary', 'early'].find((k) => has[k]) || 'Male';
  const allIds: string[] = Wv === 'all' ? secsOf(uk).filter((s: any) => canEditSec(s.id)).map((s: any) => s.id) : [];
  const shown = (Wv === 'all' ? (allView === 'week' ? allIds : []) : (Wv === 'Male' ? [edM] : Wv === 'Female' ? [edF] : Wv === 'primary' ? [edP] : Wv === 'early' ? [edE] : [edM, edF])).filter((x: string) => SEC(x));
  const e = sel && (shown.includes(sel.sec) || allIds.includes(sel.sec)) ? S.tt[sel.sec][sel.d][sel.p] : null;
  const edit = async (type: string, p: any, ok?: string) => { pushUndo([p.sec]); const r = await act(type, p, { ok }); return r && !r.failed ? r : null; };
  const pick = (d: number, p: number, id: string) => { setSel({ sec: id, d, p }); setSugg(null); };
  const move = async (id: string, from: any, to: any) => {
    const r = await edit('tt.move', { sec: id, d1: from.d, p1: from.p, d2: to.d, p2: to.p, label: 'moved' }, 'Change applied. Validation passed.');
    if (r) setSel({ sec: id, d: r.sel.d, p: r.sel.p });
  };
  const missIds = Wv === 'all' ? allIds : shown;
  const miss = missIds.map((id) => ({ id, list: S.reqs.filter((r: any) => r.sec === id && placedOf(id, r.sub) < r.per && clusterOf(r)[0] === r) })).filter((x) => x.list.length);
  const teacherOpts = (x: any, sec: any) => S.teachers.filter((t: any) => t.subs.includes(x.sub) || t.id === x.t).sort((a: any, b: any) => +(b.gender === sec.wing) - +(a.gender === sec.wing)).map((t: any) => [t.id, t.name + (t.gender !== sec.wing && sec.wing !== 'Combined' ? ` (${t.gender})` : '')] as [string, string]);
  const st = e ? sel!.p - (e.pos || 0) : 0;
  return (
    <>
      <PageHead title="Timetable Editor" desc="Edit the Male, Female, Primary or Early timetable, or Male and Female side by side. Every change is validated first.">
        <Btn icon="undo" disabled={!canUndo} onClick={undo}>Undo</Btn>
      </PageHead>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmented label="Section" value={Wv} onChange={(v) => { setW(v); setSel(null); setSugg(null); }} items={[['all', 'All classes'], ['Male', 'Male'], ['Female', 'Female'], ['Both', 'Male + Female'], ['primary', 'Primary'], ['early', 'Early']]} />
        {Wv === 'all' && <>
          <Select label="Timetable" value={uk} onChange={(v) => { setAllUk(v); setSel(null); }} options={okU.map((u) => [u, ukName(u)] as [string, string])} />
          <Segmented label="View" value={allView} onChange={(v) => { setAllView(v); setSel(null); }} items={[['day', 'One day, all classes'], ['week', 'Whole week, class by class']]} />
          <Btn icon="check" disabled={busyAll} onClick={async () => { setBusyAll(true); pushUndo(allIds); const r = await act('tt.autofill', { secs: allIds }, { quiet: true }); setBusyAll(false); if (r && !r.failed) toast(r.msg, r.left ? 'bad' : 'ok'); }}>{busyAll ? 'Placing…' : 'Auto-place all missing periods'}</Btn>
        </>}
        {(Wv === 'Male' || Wv === 'Both') && <Select search label="Male section" value={edM} onChange={setEdM} options={M.map((s: any) => [s.id, edLabel(s)])} />}
        {(Wv === 'Female' || Wv === 'Both') && <Select search label="Female section" value={edF} onChange={setEdF} options={F.map((s: any) => [s.id, edLabel(s)])} />}
        {Wv === 'primary' && <Select search label="Primary section" value={edP} onChange={setEdP} options={P.map((s: any) => [s.id, edLabel(s)])} />}
        {Wv === 'early' && <Select search label="Early section" value={edE} onChange={setEdE} options={Er.map((s: any) => [s.id, edLabel(s)])} />}
      </div>
      <Legend />
      {Wv === 'all' && allView === 'day' && (
        <div className="mb-4 min-w-0">
          <Segmented label="Day" value={String(allDay)} onChange={(v) => setAllDay(+v)} items={DAYS.map((d: string, i: number) => [String(i), d] as [string, string])} />
          <p className="my-2 text-sm text-muted">Every class in one table. Drag a lesson to another period in the same row, or click it to edit its teacher. Each move is checked for clashes first.</p>
          <Card flat className="overflow-hidden">{allIds.length ? <DayMatrix uk={uk} ids={allIds} d={allDay} sel={sel} onCell={(id, d, p) => pick(d, p, id)} onDrop={(id, a, b) => move(id, a, b)} /> : <p className="p-3 text-sm text-muted">No sections in this timetable yet.</p>}</Card>
        </div>
      )}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-4">
          {shown.map((id) => {
            const sec = SEC(id), bad = V.hard.some((h: any) => h.secs.includes(id));
            return (
              <div key={id} className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold"><Chip tone={sec.wing === 'Female' ? 'warn' : 'info'}>{sec.wing === 'Combined' ? E.SCN[sec.scope] : sec.wing}</Chip> {edLabel(sec)}</h3>
                  <Chip tone="info">{S.status[sec.uk]}</Chip>{bad ? <Chip tone="bad">Has hard issues</Chip> : <Chip tone="ok">Valid</Chip>}
                  <span className="flex-1" />
                  <Btn sm icon="lock" onClick={() => act('tt.locksec', { sec: id, lock: true }, { ok: 'Whole section locked.' })}>Lock section</Btn>
                  <Btn sm icon="unlock" onClick={() => act('tt.locksec', { sec: id, lock: false }, { ok: 'Section unlocked.' })}>Unlock</Btn>
                </div>
                <Card flat className="overflow-hidden"><TTGrid id={id} edit sel={sel} onCell={(d, p) => pick(d, p, id)} onDrop={(a, b) => move(id, a, b)} /></Card>
              </div>
            );
          })}
        </div>
        <Card className="h-fit xl:sticky xl:top-20">
          {e ? (<>
            <h3 className="text-base font-semibold">{ents(e).map((x: any) => SUB(x.sub).name).join(' + ')}</h3>
            <p className="mb-2 text-sm text-muted">{secLabel(SEC(sel!.sec))} · {DAYS[sel!.d]} · Period {st + 1}{e.len > 1 ? ' (double period)' : ''}</p>
            {ents(e).map((x: any, i: number) => (
              <div key={i} className={i ? 'mt-3 border-t border-line pt-3' : ''}>
                <div className="mb-1.5 flex items-center justify-between gap-2"><b className="text-sm">{ents(e).length > 1 ? `Group ${i + 1} · ` : ''}{SUB(x.sub).name}</b>
                  {i > 0 && <Btn sm variant="del" icon="trash" disabled={e.lock} onClick={() => edit('tt.rmpar', { sec: sel!.sec, d: sel!.d, p: sel!.p, k: i }, 'Parallel subject removed.')}>Remove</Btn>}</div>
                <div className="grid gap-2.5">
                  <Field label="Teacher (type to search)"><SearchSelect block label="Teacher" disabled={e.lock} value={x.t} options={teacherOpts(x, SEC(sel!.sec))} onChange={(v) => edit('tt.set', { sec: sel!.sec, d: sel!.d, p: sel!.p, k: i, patch: { t: v } }, 'Change applied. Validation passed.')} /></Field>
                  <Field label="Laboratory"><select className="field" value={x.room || ''} disabled={e.lock} onChange={(ev) => edit('tt.set', { sec: sel!.sec, d: sel!.d, p: sel!.p, k: i, patch: { room: ev.target.value } }, 'Change applied. Validation passed.')}>
                    <option value="">None</option>{S.rooms.filter((r: any) => r.avail || r.name === x.room).map((r: any) => <option key={r.name}>{r.name}</option>)}</select></Field>
                </div>
              </div>
            ))}
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn icon="plus" disabled={ents(e).length >= 3 || e.lock} onClick={() => setAddp(true)}>Add parallel subject</Btn>
              <Btn icon={e.lock ? 'unlock' : 'lock'} onClick={() => act('tt.lock', { sec: sel!.sec, d: sel!.d, p: sel!.p }, { ok: e.lock ? 'Period unlocked.' : 'Period locked. Regeneration will keep it.' })}>{e.lock ? 'Unlock period' : 'Lock period'}</Btn>
              <Btn variant="pri" icon="swap" onClick={async () => { const r = await act('tt.suggest', { sec: sel!.sec, d: sel!.d, p: sel!.p }); if (r && !r.failed) setSugg(r.suggestions); }}>Smart Swap</Btn>
              <Btn variant="del" icon="trash" disabled={e.lock} onClick={async () => { const r = await edit('tt.clear', { sec: sel!.sec, d: sel!.d, p: sel!.p }, 'Period cleared. It now shows as a missing period.'); if (r) setSel(null); }}>Clear</Btn>
            </div>
          </>) : <p className="text-sm text-muted">Select a period to edit it. To teach two groups of one class at the same time, select the period and choose <b>Add parallel subject</b>.</p>}
          {miss.length > 0 && (<>
            <h3 className="mb-1 mt-4 text-sm font-semibold">Missing periods</h3>
            {miss.map((m) => m.list.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between gap-2 py-1 text-sm"><span>{missIds.length > 1 ? secBase(SEC(m.id)) + ' · ' : ''}{clusterOf(r).map((x: any) => SUB(x.sub).name).join(' + ')} · {r.per - placedOf(m.id, r.sub)} left</span>
                <Btn sm onClick={async () => { const x = await edit('tt.fill', { req: r.id }); if (x) toast(x.left ? `Placed ${x.placed}. ${x.why}` : `Placed ${x.placed} ${SUB(r.sub).name} period${x.placed > 1 ? 's' : ''}.`, x.left ? 'bad' : 'ok'); }}>Place</Btn></div>)))}
          </>)}
          {sugg && (<>
            <h3 className="mb-1 mt-4 text-sm font-semibold">Smart Swap suggestions</h3>
            <div className="grid gap-2">
              {sugg.map((x) => <div key={x.i} className="flex items-center justify-between gap-2 rounded-lg border border-line p-2 text-sm"><span>{x.label}</span><Btn sm variant="pri" onClick={() => setConf(x)}>Apply</Btn></div>)}
              {!sugg.length && <p className="text-sm text-muted">No valid alternatives.</p>}
            </div>
          </>)}
          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">Locked periods are never moved by regeneration or optimization.</p>
        </Card>
      </div>
      {conf && sel && <Confirm title="Apply this change?" ok="Apply" onClose={() => setConf(null)} onOk={async () => { const c = conf; setConf(null); await move(sel.sec, { d: sel.d, p: sel.p }, { d: c.d, p: c.p }); setSugg(null); }}>
        {conf.label}<br /><span className="text-sm text-muted">Class, teacher and lab availability were checked. Weekly requirements stay satisfied.</span></Confirm>}
      {addp && sel && e && <AddParallel sec={SEC(sel.sec)} e={e} onClose={() => setAddp(false)} onAdd={async (sub, t) => { const r = await edit('tt.addpar', { sec: sel.sec, d: sel.d, p: sel.p, sub, t }, 'Parallel subject added.'); if (r) setAddp(false); }} />}
    </>
  );
}

function AddParallel({ sec, e, onClose, onAdd }: { sec: any; e: any; onClose: () => void; onAdd: (sub: string, t: string) => void }) {
  const { S } = useStore();
  const used = ents(e).map((x: any) => x.sub), subs = S.subjects.filter((x: any) => !used.includes(x.id));
  const [sub, setSub] = useState(subs[0]?.id || '');
  const tl = (s: string) => S.teachers.filter((t: any) => t.subs.includes(s)).sort((a: any, b: any) => +(b.gender === sec.wing) - +(a.gender === sec.wing));
  const [t, setT] = useState('');
  const list = tl(sub); const tv = list.some((x: any) => x.id === t) ? t : list[0]?.id || '';
  return (
    <Modal title="Add parallel subject" onClose={onClose} footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="pri" disabled={!sub || !tv} onClick={() => onAdd(sub, tv)}>Add</Btn></>}>
      <p className="mb-3 text-sm text-muted">The new subject runs at the same time as the current one, for a different group of {secBase(sec)} students.</p>
      <div className="grid gap-3">
        <Field label="Subject (type to search)"><SearchSelect block label="Subject" value={sub} onChange={setSub} options={subs.map((s: any) => [s.id, s.name] as [string, string])} /></Field>
        <Field label="Teacher (type to search)"><SearchSelect block label="Teacher" value={tv} onChange={setT} options={list.length ? list.map((x: any) => [x.id, x.name + (x.gender !== sec.wing && sec.wing !== 'Combined' ? ` (${x.gender})` : '')] as [string, string]) : [['', 'No teacher for this subject']]} /></Field>
      </div>
    </Modal>
  );
}
