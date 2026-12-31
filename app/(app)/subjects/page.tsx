'use client';
import { useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, DataList, EditBtn, DelBtn, FormDialog, Confirm, Tabs } from '@/components/ui';
import { Bar, Card, Dots, Select, SubChip } from '@/components/bits';
import { pct } from '@/lib/helpers';
const { SEC, SUB, TCH, secLabel, slotDemand, capacity, placedOf, clusterOf } = E as any;

export default function Subjects() {
  const { S, isAdmin, act, toast } = useStore();
  const [tab, setTab] = useState('cat'); const [rs, setRs] = useState('');
  const [bk, setBk] = useState<any>(null); const [cp, setCp] = useState<any>(null); const [sf, setSf] = useState<any>(null); const [rf, setRf] = useState<any>(null); const [del, setDel] = useState<any>(null);
  const autoPlace = async (ids: string[]) => { const r = await act('tt.autofill', { secs: ids }, { quiet: true }); if (r && !r.failed) toast(r.msg, r.left ? 'bad' : 'ok'); };
  if (!S) return null;
  const sec = SEC(rs) || S.sections[0];
  const rq = sec ? S.reqs.filter((r: any) => r.sec === sec.id) : [];
  const need = sec ? slotDemand(sec.id) : 0, cap = sec ? capacity(sec.uk) : 0;
  const teacherOpts: [string, string][] = S.teachers.slice().sort((a: any, b: any) => (+(b.gender === (sec?.wing)) - +(a.gender === (sec?.wing)))).map((t: any) => [t.id, `${t.name} (${t.gender})`]);
  return (
    <>
      <PageHead title="Subjects" desc="Subject catalogue and the weekly requirements each class section must receive.">
        {isAdmin && (tab === 'req'
          ? <><Btn icon="copy" onClick={() => (sec && rq.length ? setCp({ from: sec.id, to: [] }) : toast('Select a section that already has requirements.', 'bad'))}>Copy to other sections</Btn><Btn icon="plus" onClick={() => (S.sections.length && S.subjects.length && S.teachers.length ? setBk({ secs: sec ? [sec.id] : [], text: '' }) : toast('Add at least one subject, one teacher and one class section first.', 'bad'))}>Paste many</Btn><Btn variant="pri" icon="plus" onClick={() => (sec && S.subjects.length && S.teachers.length ? setRf({ sec: sec.id, sub: S.subjects[0]?.id, t: '', per: 3, dbl: 0, grp: '', rot: '', auto: '' }) : toast('Add at least one subject, one teacher and one class section first.', 'bad'))}>Add requirement</Btn></>
          : <Btn variant="pri" icon="plus" onClick={() => setSf({ name: '', type: 'Theory', diff: 2, pri: 2, max: 2, lab: '' })}>Add subject</Btn>)}
      </PageHead>
      <Tabs items={[['cat', 'Subject catalogue'], ['req', 'Weekly requirements']]} value={tab} onChange={setTab} />
      {tab === 'cat' ? (
        <Card flat className="overflow-hidden">
          <DataList rows={S.subjects} rowKey={(s: any) => s.id}
            cols={[
              { key: 'n', label: 'Subject', primary: true, render: (s: any) => <SubChip s={s} /> },
              { key: 't', label: 'Type', render: (s: any) => s.type },
              { key: 'd', label: 'Difficulty', render: (s: any) => <Dots n={s.diff} /> },
              { key: 'p', label: 'Priority', render: (s: any) => ['', 'Low', 'Medium', 'High'][s.pri] },
              { key: 'm', label: 'Max/day', num: true, render: (s: any) => s.max },
              { key: 'l', label: 'Laboratory', render: (s: any) => s.lab || '–' },
              { key: 'w', label: 'Periods/week (all sections)', num: true, render: (s: any) => S.reqs.filter((r: any) => r.sub === s.id).reduce((a: number, r: any) => a + r.per, 0) },
            ]}
            actions={isAdmin ? (s: any) => <><EditBtn onClick={() => setSf({ ...s })} /><DelBtn onClick={() => setDel({ kind: 'subject.delete', id: s.id, name: s.name })} /></> : undefined} />
        </Card>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <Select search label="Section" value={sec?.id || ''} onChange={setRs} options={S.sections.map((s: any) => [s.id, secLabel(s)])} />
            <span className="text-sm text-muted">{need} of {cap} class periods needed</span>
            <Bar v={pct(need, cap)} tone={need > cap ? 'bad' : ''} w={140} />
          </div>
          <Card flat className="overflow-hidden">
            <DataList rows={rq} rowKey={(r: any) => r.id} empty="No requirements yet. Add subjects before generating."
              cols={[
                { key: 's', label: 'Subject', primary: true, render: (r: any) => SUB(r.sub).name },
                { key: 't', label: 'Teacher', render: (r: any) => TCH(r.t)?.name },
                { key: 'p', label: 'Periods/week', num: true, render: (r: any) => r.per },
                { key: 'b', label: 'Double blocks', num: true, render: (r: any) => r.dbl },
                { key: 'w', label: 'Taught with', render: (r: any) => <span className="flex flex-wrap items-center gap-1">{r.grp && <><Chip tone="info">Parallel {r.grp}</Chip>{clusterOf(r).filter((x: any) => x !== r).map((x: any) => SUB(x.sub).name).join(', ')}</>}{r.rot && <><Chip tone="warn">Alternate days</Chip>{E.rotOf(r).filter((x: any) => x !== r).map((x: any) => SUB(x.sub).name).join(', ')}</>}{r.dbl > 0 && SUB(r.sub).lab && <Chip>{SUB(r.sub).lab}</Chip>}</span> },
                { key: 'pl', label: 'Placed', num: true, render: (r: any) => { const p = placedOf(sec.id, r.sub); return <Chip tone={p >= r.per ? 'ok' : 'bad'}>{p}/{r.per}</Chip>; } },
              ]}
              actions={isAdmin ? (r: any) => <><EditBtn onClick={() => setRf({ ...r, grp: r.grp || '', rot: r.rot || '' })} /><DelBtn onClick={() => setDel({ kind: 'req.delete', id: r.id, name: SUB(r.sub).name + ' for ' + secLabel(sec) })} /></> : undefined} />
          </Card>
        </>
      )}
      {sf && (
        <FormDialog title={sf.id ? 'Edit subject' : 'Add subject'} init={sf} onClose={() => setSf(null)}
          fields={[
            { id: 'name', label: 'Subject name' }, { id: 'type', label: 'Type', type: 'select', options: [['Theory', 'Theory'], ['Practical', 'Practical'], ['Theory + Practical', 'Theory + Practical']] },
            { id: 'diff', label: 'Difficulty', type: 'select', options: [[1, 'Light'], [2, 'Medium'], [3, 'Heavy']] }, { id: 'pri', label: 'Priority', type: 'select', options: [[1, 'Low'], [2, 'Medium'], [3, 'High']] },
            { id: 'max', label: 'Maximum periods per day', type: 'number' },
            { id: 'lab', label: 'Laboratory for double periods', type: 'select', options: [['', 'None'], ...S.rooms.map((r: any) => [r.name, r.name] as [string, string])] },
          ]}
          onSave={async (v) => { const r = await act('subject.save', v, { quiet: true }); if (!r?.failed) return null; return r.error; }} />
      )}
      {cp && (
        <FormDialog title="Copy requirements to other sections" init={cp} ok="Copy" onClose={() => setCp(null)}
          fields={[
            { id: 'from', label: 'Copy from', type: 'select', search: true, options: S.sections.filter((s: any) => S.reqs.some((r: any) => r.sec === s.id)).map((s: any) => [s.id, secLabel(s)]) },
            { id: 'to', label: 'Copy to (tick every section)', type: 'checks', options: S.sections.map((s: any) => [s.id, secLabel(s)]) },
            { id: 'auto', label: 'After copying', type: 'select', wide: true, hint: 'Auto-place puts the copied periods into the timetable of every chosen class right away, with no clashes.', options: [['', 'Only copy'], ['1', 'Copy and auto-place in the timetable']] },
          ]}
          note={<p className="mb-2 text-sm text-muted">Every subject, teacher, period count and group of the source section is copied. Subjects a section already has are skipped.</p>}
          onSave={async (v) => { const r = await act('req.copy', v, { quiet: true }); if (r?.failed) return r.error; if (v.auto) await autoPlace(v.to); return null; }} />
      )}
      {bk && (
        <FormDialog title="Paste many requirements" init={bk} ok="Add all" onClose={() => setBk(null)}
          fields={[
            { id: 'secs', label: 'Add to these sections', type: 'checks', options: S.sections.map((s: any) => [s.id, secLabel(s)]) },
            { id: 'auto', label: 'After saving', type: 'select', wide: true, hint: 'Auto-place puts the new periods into every chosen class right away, with no clashes.', options: [['', 'Only save'], ['1', 'Save and auto-place in the timetable']] },
            { id: 'text', label: 'One subject per line: Subject, Teacher, Periods per week, Double periods (optional)', type: 'area', hint: 'Example: English, Sir Ali, 5, 1   (copy from Excel works too)' },
          ]}
          onSave={async (v) => { const r = await act('req.bulk', v, { quiet: true }); if (r?.failed) return r.error; if (v.auto) await autoPlace(v.secs); return null; }} />
      )}
      {rf && (
        <FormDialog title={rf.id ? 'Edit requirement' : 'Add requirement'} init={{ ...rf, t: rf.t || teacherOpts[0]?.[0] }} onClose={() => setRf(null)}
          fields={[
            { id: 'sec', label: 'Class section (type to search)', type: 'select', search: true, options: S.sections.map((s: any) => [s.id, secLabel(s)]) },
            { id: 'sub', label: 'Subject (type to search)', type: 'select', search: true, options: S.subjects.map((s: any) => [s.id, s.name]) },
            { id: 't', label: 'Teacher (type to search)', type: 'select', search: true, options: S.teachers.slice().sort((a: any, b: any) => +(b.gender === SEC(rf.sec)?.wing) - +(a.gender === SEC(rf.sec)?.wing)).map((t: any) => [t.id, `${t.name} (${t.gender})`]) },
            { id: 'per', label: 'Periods per week', type: 'number' }, { id: 'dbl', label: 'Double periods among them', type: 'number' },
            { id: 'grp', label: 'Taught at the same time as (parallel group)', type: 'select', hint: 'Subjects with the same group letter in one section run together for different students.', options: [['', 'None'], ['A', 'Group A'], ['B', 'Group B'], ['C', 'Group C']] },
            { id: 'auto', label: 'After saving', type: 'select', wide: true, hint: 'Auto-place puts the new periods into the timetable of every chosen class right away, with no clashes. Leave it on Only save to place them later.', options: [['', 'Only save'], ['1', 'Save and auto-place in the timetable']] },
            { id: 'rot', label: 'Alternate days in one period slot (day-wise rotation)', type: 'select', wide: true, hint: 'Example: Islamiyat 3 periods and Pakistan Studies 3 periods, both Rotation 1. They share one period slot, each on different days. Another class can use the reverse days at the same time with no clash.', options: [['', 'None'], ['A', 'Rotation 1'], ['B', 'Rotation 2'], ['C', 'Rotation 3']] },
          ]}
          onSave={async (v) => { const r = await act('req.save', v, { quiet: true }); if (r?.failed) return r.error; setRs(v.sec); if (v.auto) await autoPlace([v.sec]); return null; }} />
      )}
      {del && <Confirm title="Delete" danger ok="Delete" onClose={() => setDel(null)} onOk={async () => { await act(del.kind, { id: del.id }); setDel(null); }}>
        Delete <b>{del.name}</b>?{del.kind === 'req.delete' ? ' Its placed periods will be cleared from the timetable.' : ' Subjects used in requirements cannot be deleted.'}</Confirm>}
    </>
  );
}
