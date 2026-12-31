'use client';
import Link from 'next/link';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn } from '@/components/ui';
import { Bar, barTone, Card, statusTone } from '@/components/bits';
import { completion, hardMsg, KIND, pct } from '@/lib/helpers';
const { SEC, secsOf, ukName, UKS, cellsOf, required, tstats } = E as any;

export default function Dashboard() {
  const { S, V, me, act } = useStore();
  if (!S || !V) return null;
  const filled = S.sections.reduce((a: number, s: any) => a + cellsOf(s.id), 0);
  const pub = UKS.filter((k: string) => S.status[k] === 'Published').length;
  const st = S.teachers.map((t: any) => tstats(t.id)).sort((a: any, b: any) => b.util - a.util);
  const avg = st.length ? Math.round(st.reduce((a: number, b: any) => a + b.util, 0) / st.length) : 0;
  const kp: [string, any, string?][] = [
    ['School classes', S.classes.school.length], ['College classes', S.classes.college.length], ['Primary classes', S.classes.primary.length], ['Early classes', S.classes.early.length], ['Teachers', S.teachers.length], ['Subjects', S.subjects.length],
    ['Class sections', S.sections.length], ['Scheduled periods', filled], ['Unassigned periods', V.short, V.short ? 'bad' : 'ok'], ['Teacher clashes', V.nT, V.nT ? 'bad' : 'ok'],
    ['Lab conflicts', V.nR, V.nR ? 'bad' : 'ok'], ['Completion', pct(filled, S.sections.reduce((a: number, s: any) => a + required(s.id), 0)) + '%'], ['Published', pub + ' of ' + UKS.length], ['Average teacher load', avg + '%'],
  ];
  return (
    <>
      <PageHead title="Dashboard" desc={`Academic year ${S.year} · The Orbit School & College Malakand`}>
        {me.role === 'admin' && <Link href="/generate" className="btn btn-pri">Generate timetable</Link>}
        {['admin', 'coord'].includes(me.role) && <Link href="/clashes" className="btn">Check clashes</Link>}
        <Link href="/print" className="btn">Print timetable</Link>
      </PageHead>
      {!S.sections.length && (
        <Card className="mb-4">
          <h3 className="text-base font-semibold">Start here</h3>
          <p className="mt-1 text-sm text-muted">The system is empty. Add your data in this order:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            <li><Link className="underline" href="/subjects">Subjects</Link>: add subjects, then teachers (Teachers page).</li>
            <li><Link className="underline" href="/classes">Classes</Link>: add class sections for School, College, Primary or Early.</li>
            <li><Link className="underline" href="/subjects">Requirements</Link>: assign subject, teacher and periods per week to each section.</li>
            <li><Link className="underline" href="/periods">Periods &amp; Breaks</Link> and <Link className="underline" href="/bell-timing">Bell Timing</Link>: check start time, break and assembly.</li>
            <li><Link className="underline" href="/generate">Generate</Link> the timetable, then print it.</li>
          </ol>
        </Card>
      )}
      <Card flat className="p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {kp.map(([l, v, tone]) => (
            <div key={l} className="rounded-lg bg-surface2 px-3 py-2.5">
              <b className={'block font-display text-2xl leading-none ' + (tone === 'bad' ? 'text-bad' : tone === 'ok' ? 'text-ok' : '')}>{v}</b>
              <span className="text-xs text-muted">{l}</span>
            </div>
          ))}
        </div>
      </Card>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {UKS.map((k: string) => {
          const hh = V.hard.filter((h: any) => h.secs.some((x: string) => SEC(x) && SEC(x).uk === k)).length;
          return (
            <Card key={k}>
              <div className="flex items-center justify-between gap-2"><h3 className="text-base font-semibold">{ukName(k)} timetable</h3><Chip tone={statusTone(S.status[k])}>{S.status[k]}</Chip></div>
              <div className="my-2.5"><Bar v={completion(k)} /></div>
              <p className="text-sm text-muted">{completion(k)}% of required periods placed · {secsOf(k).length} sections · starts {S.cfg[k].start}</p>
              <p className="mt-1.5 text-sm">{hh ? <><Chip tone="bad">{hh} hard issues</Chip> must be fixed before approval.</> : <Chip tone="ok">Clash-free</Chip>}</p>
              {['admin', 'mgmt'].includes(me.role) && <Link href="/approval" className="btn btn-sm mt-3">Open approval</Link>}
            </Card>
          );
        })}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-base font-semibold">Teacher workload summary</h3>{['admin', 'mgmt'].includes(me.role) && <Link href="/workload" className="btn btn-sm">Full analysis</Link>}</div>
          <ul className="divide-y divide-line">
            {st.slice(0, 7).map((x: any) => (
              <li key={x.t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_auto]">
                <span className="truncate">{x.t.name}</span>
                <div className="order-3 col-span-2 sm:order-none sm:col-span-1"><Bar v={x.util} tone={barTone(x.util)} /></div>
                <span className="text-sm tabular-nums text-muted">{x.w}/{x.t.maxWeek}</span>
                <span className="w-10 text-right text-sm tabular-nums">{x.util.toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="mb-2 text-base font-semibold">Needs attention</h3>
          {V.hard.length ? V.hard.slice(0, 4).map((h: any) => <p key={h.id} className="mb-2 text-sm"><Chip tone="bad">{KIND[h.kind]}</Chip> {hardMsg(h)}</p>) : <p className="text-sm">No hard conflicts.</p>}
          <p className="text-sm text-muted">{V.soft.length} soft warnings (gaps, long runs, preferences).</p>
          {['admin', 'coord'].includes(me.role) && <Link href="/clashes" className="btn btn-sm mt-3">Open clash detection</Link>}
        </Card>
      </div>
    </>
  );
}
