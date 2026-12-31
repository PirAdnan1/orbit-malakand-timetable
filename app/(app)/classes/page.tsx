'use client';
import { useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, DataList, EditBtn, DelBtn, FormDialog, Confirm, Tabs } from '@/components/ui';
import { Bar, Card, Select } from '@/components/bits';
import { pct } from '@/lib/helpers';
const { ents, capacity, slotDemand, cellsOf, required, secLabel } = E as any;
const COLORS = ['Green', 'Blue', 'Yellow', 'Pink', 'Red', 'White', 'Brown'];
const DOT: any = { Green: '#2e9e5b', Blue: '#2f6fd6', Yellow: '#e2b90f', Pink: '#e56aa8', Red: '#d0382c', White: '#ffffff', Brown: '#8a5a33' };
const SecChip = ({ n }: { n: string }) => <span className="chip"><i className="inline-block h-2.5 w-2.5 rounded-full border border-line" style={{ background: DOT[n] || 'var(--surface2)' }} />{n}</span>;

export default function Classes() {
  const { S, isAdmin, act } = useStore();
  const [tab, setTab] = useState('school'); const [wf, setWf] = useState('All');
  const [sf, setSf] = useState<any>(null); const [lf, setLf] = useState<any>(null); const [del, setDel] = useState<any>(null);
  if (!S) return null;
  const comb = tab === 'primary' || tab === 'early';
  const ss = S.sections.filter((s: any) => s.scope === tab && (comb || wf === 'All' || s.wing === wf));
  const useOf = (rm: string) => { let n = 0; S.sections.forEach((s: any) => S.tt[s.id].forEach((r: any[]) => r.forEach((c) => { n += ents(c).filter((e: any) => e.room === rm).length; }))); return n; };
  const newSec = { scope: ['college', 'primary', 'early'].includes(tab) ? tab : 'school', wing: wf !== 'All' ? wf : 'Male', cls: '', group: '', name: [], other: '' };
  return (
    <>
      <PageHead title="Classes & Sections" desc="Each class is split into sections (Green, Blue, Yellow, Pink, Red, White, Brown). School and College have separate Male and Female timetables. Primary and Early are one combined timetable each.">
        {isAdmin && (tab === 'labs' ? <Btn variant="pri" icon="plus" onClick={() => setLf({ name: '', cap: 30 })}>Add laboratory</Btn> : <Btn variant="pri" icon="plus" onClick={() => setSf(newSec)}>Add sections</Btn>)}
      </PageHead>
      <Tabs items={[['school', 'School'], ['college', 'College'], ['primary', 'Primary'], ['early', 'Early'], ['labs', 'Laboratories']]} value={tab} onChange={setTab} />
      {tab === 'labs' ? (
        <>
          <p className="mb-2 text-sm text-muted">Classes have no rooms of their own. Each section is its own class. Only laboratories are shared, and one laboratory can never be used by two groups at the same time.</p>
          <Card flat className="overflow-hidden">
            <DataList rows={S.rooms} rowKey={(r: any) => r.name}
              cols={[
                { key: 'n', label: 'Laboratory', primary: true, render: (r: any) => <b>{r.name}</b> },
                { key: 'c', label: 'Capacity', num: true, render: (r: any) => r.cap },
                { key: 'a', label: 'Available', render: (r: any) => r.avail ? <Chip tone="ok">Yes</Chip> : <Chip tone="bad">Closed</Chip> },
                { key: 'u', label: 'Periods used / week', num: true, render: (r: any) => useOf(r.name) },
                { key: 'ut', label: 'Utilization', render: (r: any) => <div className="w-32"><Bar v={pct(useOf(r.name), capacity('school-Male'))} /></div> },
              ]}
              actions={isAdmin ? (r: any) => <><EditBtn onClick={() => setLf({ old: r.name, name: r.name, cap: r.cap })} />
                <Btn sm icon={r.avail ? 'lock' : 'unlock'} onClick={() => act('lab.toggle', { name: r.name })}>{r.avail ? 'Close' : 'Open'}</Btn>
                <DelBtn onClick={() => setDel({ kind: 'lab.delete', p: { name: r.name }, name: r.name })} /></> : undefined} />
          </Card>
        </>
      ) : (
        <>
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <span className="flex flex-wrap items-center gap-1 text-sm text-muted">Classes: {(S.classes[tab] || []).map((c: string) => <Chip key={c}>{c}</Chip>)}</span>
            <span className="flex-1" />
            {!comb && <Select label="Filter wing" value={wf} onChange={setWf} options={['All', 'Male', 'Female'].map((x) => [x, x])} />}
          </div>
          <Card flat className="overflow-hidden">
            <DataList rows={ss} rowKey={(s: any) => s.id} empty="No sections yet. Use Add sections."
              cols={[
                { key: 'c', label: 'Class', primary: true, render: (s: any) => <b>{s.cls}{tab === 'college' && s.group ? ' · ' + s.group : ''}</b> },
                { key: 'n', label: 'Section', render: (s: any) => <SecChip n={s.name} /> },
                ...(comb ? [] : [{ key: 'w', label: 'Wing', render: (s: any) => <Chip tone={s.wing === 'Female' ? 'warn' : 'info'}>{s.wing}</Chip> }]),
                { key: 'r', label: 'Subjects', num: true, render: (s: any) => S.reqs.filter((r: any) => r.sec === s.id).length },
                { key: 'd', label: 'Class periods', num: true, render: (s: any) => slotDemand(s.id) },
                { key: 'p', label: 'Placed', num: true, render: (s: any) => `${cellsOf(s.id)}/${required(s.id)}` },
              ]}
              actions={isAdmin ? (s: any) => <><EditBtn onClick={() => setSf({ id: s.id, scope: s.scope, wing: s.wing, cls: s.cls, group: s.group, name: s.name })} /><DelBtn onClick={() => setDel({ kind: 'section.delete', p: { id: s.id }, name: secLabel(s) })} /></> : undefined} />
          </Card>
        </>
      )}
      {sf && (
        <FormDialog title={sf.id ? 'Edit section' : 'Add sections'} init={sf} onClose={() => setSf(null)}
          fields={[
            { id: 'scope', label: 'Academic section', type: 'select', options: [['school', 'School'], ['college', 'College'], ['primary', 'Primary'], ['early', 'Early']] },
            { id: 'wing', label: 'Wing (School and College only)', type: 'select', options: [['Male', 'Male'], ['Female', 'Female']], show: (v: any) => v.scope === 'school' || v.scope === 'college' },
            { id: 'cls', label: 'Class', hint: 'e.g. 10th, 1st Year, Class 3, Nursery' }, { id: 'group', label: 'College group (College only)', hint: 'e.g. Pre-Medical', show: (v: any) => v.scope === 'college' },
            sf.id ? { id: 'name', label: 'Section (colour or name)' } : { id: 'name', label: 'Sections (tick one or more colours)', type: 'checks', options: COLORS.map((c) => [c, c]) },
            ...(sf.id ? [] : [{ id: 'other', label: 'Other section name (optional)', hint: 'e.g. Orange' }]),
          ]}
          onSave={async (v) => {
            const r = sf.id ? await act('section.save', v, { quiet: true }) : await act('section.add', { scope: v.scope, wing: v.wing, cls: v.cls, group: v.group, names: [...(v.name || []), ...(String(v.other || '').trim() ? [String(v.other).trim()] : [])] }, { quiet: true });
            if (r?.failed) return r.error; setTab(v.scope); return null;
          }} />
      )}
      {lf && <FormDialog title={lf.old ? 'Edit laboratory' : 'Add laboratory'} init={lf} onClose={() => setLf(null)} fields={[{ id: 'name', label: 'Laboratory name' }, { id: 'cap', label: 'Capacity', type: 'number' }]}
        onSave={async (v) => { const r = await act('lab.save', v, { quiet: true }); return r?.failed ? r.error : null; }} />}
      {del && <Confirm title="Delete" danger ok="Delete" onClose={() => setDel(null)} onOk={async () => { await act(del.kind, del.p); setDel(null); }}>
        Delete <b>{del.name}</b>?{del.kind === 'section.delete' ? ' Its subject requirements and timetable will be deleted too.' : ' A laboratory that is used in a timetable or by a subject cannot be deleted.'}</Confirm>}
    </>
  );
}
