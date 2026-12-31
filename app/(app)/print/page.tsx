'use client';
import { useEffect, useMemo, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn } from '@/components/ui';
import { Select } from '@/components/bits';
import { FULL, overallSheet, classSheet, teacherSheet, twSheets } from '@/lib/sheets';
import { TWSC, TWW } from '@/lib/tw';
const { UKS, ukName, dayOn, secLabel } = E as any;
const WINGS = ['Male', 'Female'];

export default function Print() {
  const { S, V, me, ui, setUi } = useStore();
  const isT = me.role === 'teacher';
  const initKey = ui.printKind === 'class' && ui.printSec ? 'cl-' + ui.printSec : ui.printKind === 'teacher' && ui.printTeacher ? 'te-' + ui.printTeacher : ui.printKind === 'tw' ? 'tw' : 'sc-school-Male';
  const [k, setK] = useState(isT ? 'te-' + me.teacherId : initKey);
  const [day, setDay] = useState<number>(ui.pday ?? 0); const [paper, setPaper] = useState('A4'); const [colour, setColour] = useState('color');
  const [sc, setSc] = useState(ui.tws || 'both'); const [wg, setWg] = useState(ui.tww || 'Male');
  useEffect(() => { setUi({ printKind: undefined }); /* consume one-shot hint */ }, []); // eslint-disable-line
  useEffect(() => {
    let st = document.getElementById('pgsz') as HTMLStyleElement | null;
    if (!st) { st = document.createElement('style'); st.id = 'pgsz'; document.head.appendChild(st); }
    st.textContent = `@page{size:${paper} landscape;margin:0}`;
  }, [paper]);
  const html = useMemo(() => {
    if (!S || !V) return '';
    const x = { paper, hard: V.hard.length };
    const one = (u: string) => (dayOn(u, day) ? overallSheet(u, day, x) : `<div class="card text-muted">${FULL[day]} is not a working day for ${ukName(u)}.</div>`);
    if (k.startsWith('sc-')) return one(k.slice(3));
    if (k.startsWith('ov-')) { const w = k.slice(3); return one('school-' + w) + '<div class="no-print" style="height:18px"></div>' + one('college-' + w); }
    if (k === 'tw') return twSheets(sc, wg, day, x);
    if (k.startsWith('cl-')) return E.SEC(k.slice(3)) ? classSheet(k.slice(3), x) : '';
    if (k.startsWith('te-')) return E.TCH(k.slice(3)) ? teacherSheet(k.slice(3), x) : '';
    return '';
  }, [S, V, k, day, paper, sc, wg]);
  if (!S || !V) return null;
  const allowed = (id: string) => me.role !== 'coord' || !me.coordSections.length || me.coordSections.includes(id);
  const opts: [string, string][] = isT ? [['te-' + me.teacherId, 'My timetable']] : [
    ['tw', 'Teacher-wise timetable (all teachers)'],
    ...UKS.map((u: string) => ['sc-' + u, 'Complete ' + ukName(u) + ' timetable'] as [string, string]),
    ...WINGS.map((w) => ['ov-' + w, 'Overview · School and College (' + w + ')'] as [string, string]),
    ...S.sections.filter((s: any) => allowed(s.id)).map((s: any) => ['cl-' + s.id, 'Weekly · ' + secLabel(s)] as [string, string]),
    ...S.teachers.map((t: any) => ['te-' + t.id, 'Teacher · ' + t.name] as [string, string]),
  ];
  const wk = k.startsWith('ov-') || k.startsWith('sc-') || k === 'tw';
  const days = FULL.map((n, i) => [String(i), n] as [string, string]).filter((x) => UKS.some((u: string) => dayOn(u, +x[0])));
  return (
    <>
      <PageHead title="Print & PDF" desc="Official one-page landscape sheets in the Orbit layout. Choose a colour or a simple black-and-white print style." />
      <div className="no-print mb-3 flex flex-wrap items-center gap-2">
        <Select search label="Document" value={k} onChange={setK} options={opts} className="max-w-full" />
        {k === 'tw' && <><Select label="School or College" value={sc} onChange={setSc} options={TWSC} /><Select label="Male or Female" value={wg} onChange={setWg} options={TWW} /></>}
        {wk && <label className="flex items-center gap-2 text-sm text-muted">Day <Select label="Day" value={String(day)} onChange={(v) => setDay(+v)} options={days} /></label>}
        <label className="flex items-center gap-2 text-sm text-muted">Paper <Select label="Paper size" value={paper} onChange={setPaper} options={[['A4', 'A4'], ['A3', 'A3']]} /></label>
        <label className="flex items-center gap-2 text-sm text-muted">Print style <Select label="Print style" value={colour} onChange={setColour} options={[['color', 'Colour timetable'], ['bw', 'Simple (no colour)']]} /></label>
        <Chip tone="info">One page · landscape</Chip>
        <span className="flex-1" />
        <Btn variant="pri" icon="print" onClick={() => window.print()}>Print or save as PDF</Btn>
      </div>
      {V.hard.length > 0 && <p className="no-print mb-2 text-sm"><Chip tone="bad">Conflicts present</Chip> Sheets are stamped with the timetable status until it is approved and published.</p>}
      <div className={'printcard rounded-xl bg-surface2 p-2 sm:p-3' + (colour === 'bw' ? ' bw' : '')} dangerouslySetInnerHTML={{ __html: html }} />
      <p className="no-print mt-2 text-sm text-muted">Print opens your printer dialog. Pick a printer, or choose “Save as PDF” as the destination to keep a file. Each sheet is one landscape page and prints exactly as shown, including the logo and title year. Choose Simple (no colour) for a plain black-and-white sheet.</p>
    </>
  );
}
