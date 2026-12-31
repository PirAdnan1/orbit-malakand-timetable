'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Tabs } from '@/components/ui';
import { Card, Select } from '@/components/bits';
import { TWTable } from '@/components/tw-table';
import { twModel, twTitle, TWSC, TWW } from '@/lib/tw';
const { SUB, TCH, DAYS, tm, fmt, dayOn, ents, secShort, unav, tstats } = E as any;

function TeacherGrid({ tid }: { tid: string }) {
  const { S } = useStore();
  const t = TCH(tid), uks: string[] = E.teacherUks(t);
  const mx = Math.max(...uks.map((u) => S.cfg[u].n));
  return (
    <div className="overflow-x-auto"><table className="tt">
      <thead><tr><th className="dn">Day</th>{Array.from({ length: mx }, (_, i) => <th key={i}>Period {i + 1}<small>{uks.map((u) => E.SCN[E.scOf(u)] + ' ' + (tm(u).slots[i] ? fmt(tm(u).slots[i].s) : '–')).join(' · ')}</small></th>)}</tr></thead>
      <tbody>{[0, 1, 2, 3, 4, 5].filter((d) => uks.some((u) => dayOn(u, d))).map((d) => (
        <tr key={d}><th className="dn">{DAYS[d]}</th>
          {Array.from({ length: mx }, (_, p) => {
            const items: any[] = [];
            for (const s of S.sections) ents(S.tt[s.id][d][p]).forEach((e: any) => { if (e.t === tid) items.push(<div key={s.id + e.sub} className={'tc ' + (s.scope === 'school' ? 's' : 'c')}><b>{SUB(e.sub).name}</b><small>{secShort(s)}{s.wing === 'Combined' ? ' · ' + E.SCN[s.scope] : s.wing !== t.gender ? ' · ' + s.wing : ''}{e.room ? ' · ' + e.room : ''}</small></div>); });
            const off = unav(t, d, p);
            return <td key={p} className={'slot' + (off ? ' off' : !items.length ? ' free' : '')} style={{ height: 'auto', minHeight: 56 }}>{items.length ? items : off ? 'Unavailable' : 'Free'}</td>;
          })}
        </tr>))}</tbody>
    </table></div>
  );
}

export default function TeacherTT() {
  const { S, me, ui, setUi } = useStore();
  const isT = me.role === 'teacher';
  const view = isT ? 'one' : ui.ttTab || 'one';
  const sc = ui.tws || 'both', wg = ui.tww || 'Male', day = ui.pday ?? 0;
  const m = useMemo(() => (S && view === 'all' ? twModel(sc, wg, day) : null), [S, view, sc, wg, day]);
  if (!S) return null;
  const L = isT ? S.teachers.filter((t: any) => t.id === me.teacherId) : S.teachers;
  if (!L.length) return <Card>No teacher record is linked to your account. Ask the administrator.</Card>;
  const tid = L.some((t: any) => t.id === ui.ttT) ? ui.ttT : L[0].id;
  const x = tstats(tid), t = x.t;
  return (
    <>
      <PageHead title="Teacher Timetable" desc="One teacher at a time, or every teacher together for a School or College section, Male, Female or both.">
        <Link href="/print" onClick={() => setUi({ printKind: view === 'all' && !isT ? 'tw' : 'teacher', printTeacher: tid, tws: sc, tww: wg, pday: m?.d ?? day })} className="btn">Print / PDF</Link>
      </PageHead>
      {!isT && <Tabs items={[['one', 'One teacher'], ['all', 'All teachers']]} value={view} onChange={(v) => setUi({ ttTab: v })} />}
      {view === 'all' && m ? (
        <>
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-muted">Section <Select label="School or College" value={m.sc} onChange={(v) => setUi({ tws: v })} options={TWSC} /></label>
            <label className="flex items-center gap-2 text-sm text-muted">Wing <Select label="Male or Female" value={m.wg} onChange={(v) => setUi({ tww: v })} options={TWW} /></label>
            <label className="flex items-center gap-2 text-sm text-muted">Day <Select label="Day" value={String(m.d)} onChange={(v) => setUi({ pday: +v })} options={m.days.map((d: number) => [String(d), DAYS[d]])} /></label>
            <Chip tone="info">{m.rows.length} teachers</Chip>
          </div>
          <p className="mb-2 text-sm text-muted">{twTitle(m.sc, m.wg)} · {DAYS[m.d]}. Each cell shows the class and subject. Total is the periods taught that day.</p>
          <Card flat className="overflow-hidden"><TWTable m={m} /></Card>
        </>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {isT ? <b>{t.name}</b> : <Select search label="Teacher" value={tid} onChange={(v) => setUi({ ttT: v })} options={L.map((o: any) => [o.id, `${o.name} · ${o.scope}`])} />}
            <Chip tone="info">{x.w} periods this week</Chip><Chip>{x.cl} class sections</Chip><Chip>{x.sb} subjects</Chip><Chip>{x.free} periods below limit</Chip>{t.scope === 'Both' && <Chip tone="warn">Teaches all sections</Chip>}
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm"><span className="tc s !px-2.5 !py-0.5">School</span><span className="tc c !px-2.5 !py-0.5">College, Primary, Early</span><span className="text-muted">Grey cells show times the teacher cannot teach.</span></div>
          <Card flat className="overflow-hidden"><TeacherGrid tid={tid} /></Card>
          <Card className="mt-4"><h3 className="mb-2 text-base font-semibold">Periods per day</h3>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">{x.per.map((n: number, d: number) => <div key={d}><div className="text-sm text-muted">{DAYS[d]}</div><b className="font-display text-xl">{n}</b></div>)}</div></Card>
        </>
      )}
    </>
  );
}
