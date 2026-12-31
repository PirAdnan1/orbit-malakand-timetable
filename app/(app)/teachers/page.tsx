'use client';
import { useMemo, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, DataList, EditBtn, DelBtn, FormDialog, Confirm, Modal, Field } from '@/components/ui';
import { Card, Select } from '@/components/bits';
import { impParse } from '@/lib/helpers';
const { SUB, tstats } = E as any;

export default function Teachers() {
  const { S, isAdmin, act } = useStore();
  const [q, setQ] = useState(''); const [sc, setSc] = useState('All'); const [g, setG] = useState('All');
  const [form, setForm] = useState<any>(null); const [del, setDel] = useState<any>(null); const [imp, setImp] = useState(false);
  const L = useMemo(() => !S ? [] : S.teachers.filter((t: any) => (sc === 'All' || t.scope === sc) && (g === 'All' || t.gender === g) && (t.name + t.emp + t.dept).toLowerCase().includes(q.toLowerCase())), [S, q, sc, g]);
  if (!S) return null;
  const blank = { name: '', gender: 'Male', emp: '', dept: '', scope: 'School', maxDay: 6, maxWeek: 30, unav: '', pref: '', status: 'Active', subs: [] };
  return (
    <>
      <PageHead title="Teachers" desc="Teacher records, limits and availability. Teachers shared between School and College are checked together.">
        {isAdmin && <><Btn icon="upload" onClick={() => setImp(true)}>Import list</Btn><Btn variant="pri" icon="plus" onClick={() => setForm(blank)}>Add teacher</Btn></>}
      </PageHead>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className="field !w-full sm:!w-64" placeholder="Search name, ID or department" aria-label="Search teachers" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Filter section" value={sc} onChange={setSc} options={[['All', 'All'], ['School', 'School'], ['College', 'College'], ['Primary', 'Primary'], ['Early', 'Early'], ['Both', 'All sections']]} />
        <Select label="Filter gender" value={g} onChange={setG} options={['All', 'Male', 'Female'].map((x) => [x, x])} />
        <span className="text-sm text-muted">{L.filter((t: any) => t.gender === 'Female').length} female · {L.filter((t: any) => t.gender === 'Male').length} male</span>
      </div>
      <Card flat className="overflow-hidden">
        <DataList rows={L} rowKey={(t: any) => t.id} empty="No teachers match."
          cols={[
            { key: 'n', label: 'Teacher', primary: true, render: (t: any) => <><b>{t.name}</b><span className="ml-2 text-xs font-normal text-muted">{t.emp}</span></> },
            { key: 'g', label: 'Gender', render: (t: any) => <Chip>{t.gender}</Chip> },
            { key: 'd', label: 'Department', render: (t: any) => t.dept || '–' },
            { key: 's', label: 'Section', render: (t: any) => <Chip tone={t.scope === 'Both' ? 'info' : ''}>{t.scope === 'Both' ? 'All sections' : t.scope}</Chip> },
            { key: 'u', label: 'Subjects', render: (t: any) => <span className="flex flex-wrap gap-1">{t.subs.map((s: string) => <Chip key={s}>{SUB(s)?.name}</Chip>)}</span> },
            { key: 'c', label: 'Classes', num: true, render: (t: any) => tstats(t.id).cl },
            { key: 'md', label: 'Max/day', num: true, render: (t: any) => t.maxDay },
            { key: 'mw', label: 'Max/week', num: true, render: (t: any) => t.maxWeek },
            { key: 'un', label: 'Unavailable', render: (t: any) => <span className="text-xs">{t.unav.join(', ') || '–'}</span> },
            { key: 'st', label: 'Status', render: (t: any) => <Chip tone={t.status === 'Active' ? 'ok' : 'warn'}>{t.status}</Chip> },
          ]}
          actions={isAdmin ? (t: any) => <><EditBtn onClick={() => setForm({ ...t, unav: t.unav.join(', '), pref: t.pref.join(', ') })} label={`Edit`} /><DelBtn onClick={() => setDel(t)} /></> : undefined} />
      </Card>
      {form && (
        <FormDialog title={form.id ? 'Edit teacher' : 'Add teacher'} init={form} onClose={() => setForm(null)}
          fields={[
            { id: 'name', label: 'Teacher name' }, { id: 'gender', label: 'Gender', type: 'select', options: [['Male', 'Male'], ['Female', 'Female']] },
            { id: 'emp', label: 'Employee ID' }, { id: 'dept', label: 'Department' },
            { id: 'scope', label: 'Academic section', type: 'select', options: [['School', 'School'], ['College', 'College'], ['Primary', 'Primary'], ['Early', 'Early'], ['Both', 'All sections']] },
            { id: 'status', label: 'Status', type: 'select', options: [['Active', 'Active'], ['On leave', 'On leave']] },
            { id: 'maxDay', label: 'Maximum periods per day', type: 'number' }, { id: 'maxWeek', label: 'Maximum periods per week', type: 'number' },
            { id: 'unav', label: 'Unavailable', hint: 'e.g. Wed:8, Tue' }, { id: 'pref', label: 'Preferred free periods', hint: 'e.g. Fri:6' },
            { id: 'subs', label: 'Assigned subjects', type: 'checks', options: S.subjects.map((s: any) => [s.id, s.name]) },
          ]}
          onSave={async (v) => { const r = await act('teacher.save', v, { quiet: true }); return r?.failed ? r.error : null; }} />
      )}
      {del && <DeleteTeacher t={del} onClose={() => setDel(null)} />}
      {imp && <ImportDialog onClose={() => setImp(false)} />}
    </>
  );
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const { S, act, toast } = useStore();
  const [text, setText] = useState(''); const [g, setG] = useState('Male'); const [busy, setBusy] = useState(false);
  const R = useMemo(() => impParse(text, g, S.teachers, S.subjects), [text, g, S]);
  const ok = R.filter((r: any) => !r.err); const f = ok.filter((r: any) => r.gender === 'Female').length;
  const example = 'Name, Gender, Employee ID, Department, Section, Subjects, Max/day, Max/week\nSample Madam, Female, OSC-901, English, Both, English, 6, 30\nSample Madam Two, Female, OSC-902, Science, Primary, Science, 6, 28\nSample Sb, Male, OSC-903, Mathematics, School, Mathematics, 6, 30';
  return (
    <Modal wide title="Import teachers from a list" onClose={onClose}
      footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="pri" disabled={busy} onClick={async () => {
        if (!ok.length) { toast('No valid teachers to import. Check the preview.', 'bad'); return; }
        setBusy(true); const r = await act('teacher.import', { text, gender: g }, { ok: `Imported ${ok.length} teachers (${f} female, ${ok.length - f} male).` }); setBusy(false); if (!r?.failed) onClose();
      }}>Import teachers</Btn></>}>
      <p className="mb-3 text-sm">One teacher per line, comma or tab separated. Only the name is required. Lines starting with # are ignored. Column order: <b>Name, Gender, Employee ID, Department, Section, Subjects</b> (separate subjects with ;), <b>Max/day, Max/week</b>. A header row with these names is also understood, in any order.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Gender for lines that do not give one"><select className="field" value={g} onChange={(e) => setG(e.target.value)}><option>Male</option><option>Female</option></select></Field>
        <Field label="Choose a CSV or text file"><input className="field" type="file" accept=".csv,.txt,.tsv" onChange={(e) => { const fl = e.target.files?.[0]; if (!fl) return; const rd = new FileReader(); rd.onload = () => setText(String(rd.result)); rd.readAsText(fl); }} /></Field>
        <div className="sm:col-span-2"><Field label="Or paste the list"><textarea className="field font-mono text-[12.5px]" rows={6} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} /></Field></div>
      </div>
      <Btn sm className="mt-2" onClick={() => setText(example)}>Fill an example</Btn>
      <div className="mt-4">
        {R.length ? (<>
          <p className="mb-2 flex flex-wrap gap-1.5 text-sm"><Chip tone="ok">{ok.length} ready</Chip><Chip>{f} female</Chip><Chip>{ok.length - f} male</Chip>{R.length - ok.length > 0 && <Chip tone="bad">{R.length - ok.length} will be skipped</Chip>}</p>
          <div className="max-h-60 overflow-auto rounded-lg border border-line"><table className="tbl"><thead><tr><th>Line</th><th>Name</th><th>Gender</th><th>ID</th><th>Section</th><th>Subjects</th><th>Result</th></tr></thead><tbody>
            {R.map((r: any) => <tr key={r.line}><td>{r.line}</td><td>{r.name}</td><td>{r.gender}</td><td>{r.emp || '–'}</td><td>{r.scope}</td><td className="text-xs">{r.subIds.map((s: string) => SUB(s).name).join(', ') || '–'}</td><td>{r.err ? <Chip tone="bad">{r.err}</Chip> : <Chip tone="ok">Ready</Chip>}{r.warn.map((w: string) => <div key={w} className="text-xs text-muted">{w}</div>)}</td></tr>)}
          </tbody></table></div></>) : <p className="text-sm text-muted">Nothing to preview yet.</p>}
      </div>
    </Modal>
  );
}

function DeleteTeacher({ t, onClose }: { t: any; onClose: () => void }) {
  const { S, act } = useStore();
  const busyClasses = S.reqs.filter((r: any) => r.t === t.id).length;
  const others = S.teachers.filter((x: any) => x.id !== t.id).sort((a: any, b: any) => (+(b.gender === t.gender) - +(a.gender === t.gender)) || (+b.subs.some((s: string) => t.subs.includes(s)) - +a.subs.some((s: string) => t.subs.includes(s))));
  const [to, setTo] = useState(others[0]?.id || '');
  return (
    <Confirm title="Delete teacher" danger ok="Delete" onClose={onClose} onOk={async () => { const r = await act('teacher.delete', { id: t.id, reassignTo: busyClasses ? to : undefined }); if (!r?.failed) onClose(); }}>
      Delete <b>{t.name}</b>?
      {busyClasses > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-sm">This teacher has {busyClasses} subject requirement{busyClasses > 1 ? 's' : ''} with periods in the timetable. Pick who takes them over:</p>
          <select className="field" aria-label="Teacher to take over" value={to} onChange={(e) => setTo(e.target.value)}>
            {others.map((x: any) => <option key={x.id} value={x.id}>{x.name} ({x.gender}{x.subs.some((s: string) => t.subs.includes(s)) ? ', same subject' : ''})</option>)}
          </select>
          <p className="mt-1.5 text-xs text-muted">Run Clash Detection afterwards, because the new teacher may already be busy at those times.</p>
        </div>
      )}
    </Confirm>
  );
}
