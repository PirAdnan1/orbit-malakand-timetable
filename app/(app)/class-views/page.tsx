'use client';
import { useState } from 'react';
import Link from 'next/link';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Tabs } from '@/components/ui';
import { Card, Select } from '@/components/bits';
import { Legend, TTGrid } from '@/components/grid';
const { SEC, SUB, TCH, secLabel, secShort, ukName, cellsOf, required, placedOf } = E as any;

export default function ClassViews() {
  const { S, setUi } = useStore();
  const [sc, setSc] = useState('all'); const [ww, setWw] = useState('All'); const [q, setQ] = useState(''); const [pick, setPick] = useState('');
  if (!S) return null;
  const L = S.sections.filter((s: any) => (sc === 'all' || s.scope === sc) && (ww === 'All' || s.wing === ww || s.wing === 'Combined') && secLabel(s).toLowerCase().includes(q.toLowerCase()));
  const id = (L.find((s: any) => s.id === pick) || L[0])?.id;
  const sec = id && SEC(id);
  const f = id ? cellsOf(id) : 0, n = id ? required(id) : 0;
  return (
    <>
      <PageHead title="Class Timetables" desc="Read-only timetable for every class, group and section." />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className="field !w-full sm:!w-64" placeholder="Search class, group or section" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select label="Academic section" value={sc} onChange={setSc} options={[['all', 'All sections'], ['school', 'School only'], ['college', 'College only'], ['primary', 'Primary only'], ['early', 'Early only']]} />
        <Select label="Wing" value={ww} onChange={setWw} options={['All', 'Male', 'Female'].map((x) => [x, x])} />
      </div>
      {!sec ? <Card className="text-muted">No section matches.</Card> : (<>
        <div className="mb-3 overflow-x-auto"><Tabs items={L.map((s: any) => [s.id, `${secShort(s)} · ${E.wTag(s)}`])} value={id} onChange={setPick} /></div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold">{secLabel(sec)}</h3><Chip tone="info">{ukName(sec.uk)}</Chip><Chip tone={f >= n ? 'ok' : 'bad'}>{f}/{n} periods</Chip>
          <span className="flex-1" />
          <Link href="/print" onClick={() => setUi({ printKind: 'class', printSec: id })} className="btn btn-sm">Print</Link>
        </div>
        <Legend />
        <Card flat className="overflow-hidden"><TTGrid id={id} /></Card>
        <Card className="mt-4"><h3 className="mb-2 text-base font-semibold">Weekly subject count</h3>
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Subject</th><th>Teacher</th><th className="num">Placed</th><th className="num">Required</th></tr></thead><tbody>
            {S.reqs.filter((r: any) => r.sec === id).map((r: any) => <tr key={r.id}><td>{SUB(r.sub).name}</td><td>{TCH(r.t)?.name}</td><td className="num">{placedOf(id, r.sub)}</td><td className="num">{r.per}</td></tr>)}
          </tbody></table></div></Card>
      </>)}
    </>
  );
}
