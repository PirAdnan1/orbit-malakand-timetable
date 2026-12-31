'use client';
import { useMemo, useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Btn, Tabs } from '@/components/ui';
import { Bar, Card } from '@/components/bits';
import { KIND, fmtAt, pct } from '@/lib/helpers';
const { SEC, UKS, DAYS, ukName, ents, placedOf, cellsOf, required, capacity, secLabel, tstats } = E as any;
type Rep = { head: string[]; num?: number[]; rows: (string | number)[][]; bar?: number };
const TABS: [string, string][] = [['wk', 'Teacher weekly'], ['dy', 'Teacher daily'], ['sd', 'Subject distribution'], ['cc', 'Class completion'], ['av', 'Availability'], ['ru', 'Laboratory use'], ['ch', 'Clash history'], ['cg', 'Changes']];

export default function Reports() {
  const { S } = useStore();
  const [tab, setTab] = useState('wk');
  const rep: Rep | null = useMemo(() => {
    if (!S) return null;
    switch (tab) {
      case 'wk': return { head: ['Teacher', 'Periods', 'Max', 'Utilization'], num: [1, 2, 3], rows: S.teachers.map((t: any) => { const x = tstats(t.id); return [t.name, x.w, t.maxWeek, x.util.toFixed(1) + '%']; }) };
      case 'dy': return { head: ['Teacher', ...DAYS], num: [1, 2, 3, 4, 5, 6], rows: S.teachers.map((t: any) => [t.name, ...tstats(t.id).per]) };
      case 'sd': return { head: ['Subject', ...UKS.map(ukName), 'Total'], num: [1, 2, 3, 4, 5], rows: S.subjects.map((s: any) => { const v = UKS.map((k: string) => S.reqs.filter((r: any) => r.sub === s.id && SEC(r.sec).uk === k).reduce((a: number, r: any) => a + placedOf(r.sec, r.sub), 0)); return [s.name, ...v, v.reduce((a: number, b: number) => a + b, 0)]; }) };
      case 'cc': return { head: ['Section', 'Placed', 'Required', 'Unassigned', 'Progress'], num: [1, 2, 3], bar: 4, rows: S.sections.map((s: any) => { const f = cellsOf(s.id), n = required(s.id); return [secLabel(s), f, n, Math.max(0, n - f), pct(f, n)]; }) };
      case 'av': return { head: ['Teacher', 'Wing', 'Unavailable', 'Preferred free'], rows: S.teachers.map((t: any) => [t.name, t.gender, t.unav.join(', ') || '–', t.pref.join(', ') || '–']) };
      case 'ru': return { head: ['Laboratory', 'Type', 'Periods/week', 'Utilization'], num: [2], bar: 3, rows: S.rooms.map((r: any) => { let n = 0; S.sections.forEach((s: any) => S.tt[s.id].forEach((x: any[]) => x.forEach((c) => ents(c).forEach((e: any) => { if (e.room === r.name) n++; })))); return [r.name, r.kind, n, pct(n, capacity('school-Male'))]; }) };
      case 'ch': return { head: ['Detected', 'Type', 'Description', 'State'], rows: S.clashLog.map((l: any) => [fmtAt(l.at), KIND[l.kind], l.msg, l.state]) };
      default: return { head: ['When', 'By', 'Change'], rows: S.changes.map((c: any) => [fmtAt(c.at), c.by, c.msg]) };
    }
  }, [S, tab]);
  if (!S || !rep) return null;
  const title = TABS.find((t) => t[0] === tab)![1];
  function csv() {
    const q = (x: any) => '"' + String(x).replace(/"/g, '""') + '"';
    const body = [rep!.head, ...rep!.rows.map((r) => r.map((c, i) => (i === rep!.bar ? c + '%' : c)))].map((r) => r.map(q).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `Orbit ${title} ${S.year}`.replace(/[^A-Za-z0-9 _.-]+/g, '-').replace(/\s+/g, '-') + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <>
      <PageHead title="Reports" desc="Workload, completion, labs and clash history. Download as a spreadsheet file or print as PDF.">
        <Btn icon="table" onClick={csv}>Download for Excel</Btn><Btn icon="print" onClick={() => window.print()}>Print / PDF</Btn>
      </PageHead>
      <Tabs items={TABS} value={tab} onChange={setTab} />
      <h2 className="mb-2 hidden text-lg font-bold print:block">Orbit · {title} · {S.year}</h2>
      <Card flat className="overflow-x-auto">
        <table className="tbl">
          <thead><tr>{rep.head.map((h, i) => <th key={i} className={rep.num?.includes(i) ? 'num' : ''}>{h}</th>)}</tr></thead>
          <tbody>
            {rep.rows.map((r, ri) => <tr key={ri}>{r.map((c, i) => <td key={i} className={rep.num?.includes(i) ? 'num' : ''}>{i === rep.bar ? <div className="flex min-w-[140px] items-center gap-2"><div className="flex-1"><Bar v={+c} /></div><span className="w-10 text-right text-sm tabular-nums">{c}%</span></div> : c}</td>)}</tr>)}
            {!rep.rows.length && <tr><td colSpan={rep.head.length} className="text-muted">Nothing to show.</td></tr>}
          </tbody>
        </table>
      </Card>
    </>
  );
}
