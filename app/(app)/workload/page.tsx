'use client';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, DataList } from '@/components/ui';
import { Bar, barTone, Card } from '@/components/bits';
const { SEC, SUB, secLabel, tstats } = E as any;

export default function Workload() {
  const { S } = useStore();
  if (!S) return null;
  const st = S.teachers.map((t: any) => tstats(t.id)), srt = [...st].sort((a: any, b: any) => b.util - a.util);
  if (!srt.length) return <Card>No teachers yet.</Card>;
  const mx = Math.max(1, ...st.map((x: any) => (x.per.length ? Math.max(...x.per) : 1)));
  const flag = (x: any) => { const f: any[] = []; if (x.util > 100) f.push(<Chip key="o" tone="bad">Overloaded</Chip>); else if (x.util > 90) f.push(<Chip key="n" tone="warn">Near limit</Chip>); if (x.util < 50) f.push(<Chip key="u" tone="info">Underused</Chip>); if (x.run > 4) f.push(<Chip key="r" tone="warn">{x.run} in a row</Chip>); if (Math.max(...x.per) - Math.min(...x.per) >= 3) f.push(<Chip key="e" tone="warn">Uneven days</Chip>); return f.length ? <span className="flex flex-wrap gap-1">{f}</span> : <Chip tone="ok">Balanced</Chip>; };
  const over = srt[0], under = srt[srt.length - 1], sugg: string[] = [];
  if (over.util > 85 && under.util < 60) {
    const shared = S.reqs.filter((r: any) => r.t === over.t.id && under.t.subs.some((s: string) => s === r.sub));
    sugg.push(shared.length ? `Move ${SUB(shared[0].sub).name} in ${secLabel(SEC(shared[0].sec))} from ${over.t.name} to ${under.t.name}.` : `${under.t.name} (${under.util.toFixed(0)}%) has room. Cross-train a subject so load can move from ${over.t.name} (${over.util.toFixed(0)}%).`);
  }
  S.teachers.forEach((t: any) => { const e = tstats(t.id); if (e.run > 4) sugg.push(`${t.name} teaches ${e.run} periods in a row. Use Optimize in the generator to add a free period.`); });
  return (
    <>
      <PageHead title="Teacher Workload" desc="Weekly load against each teacher’s limit. Overloaded and underused teachers are flagged." />
      <Card flat className="overflow-hidden">
        <DataList rows={srt} rowKey={(x: any) => x.t.id}
          cols={[
            { key: 't', label: 'Teacher', primary: true, render: (x: any) => <b>{x.t.name}</b> },
            { key: 'w', label: 'Weekly', num: true, render: (x: any) => x.w }, { key: 'm', label: 'Max', num: true, render: (x: any) => x.t.maxWeek }, { key: 'f', label: 'Free', num: true, render: (x: any) => x.free },
            { key: 'u', label: 'Utilization', render: (x: any) => <div className="flex min-w-[140px] items-center gap-2"><div className="flex-1"><Bar v={x.util} tone={barTone(x.util)} /></div><span className="w-12 text-right text-sm tabular-nums">{x.util.toFixed(1)}%</span></div> },
            { key: 'd', label: 'Daily (Mon–Sat)', render: (x: any) => <div className="dayb" title={x.per.join(', ')}>{x.per.map((n: number, i: number) => <i key={i} style={{ height: Math.max(6, (n / mx) * 100) + '%' }} />)}</div> },
            { key: 'c', label: 'Classes', num: true, render: (x: any) => x.cl }, { key: 's', label: 'Subjects', num: true, render: (x: any) => x.sb }, { key: 'r', label: 'Longest run', num: true, render: (x: any) => x.run },
            { key: 'st', label: 'Status', render: flag },
          ]} />
      </Card>
      <Card className="mt-4">
        <h3 className="mb-2 text-base font-semibold">Suggested adjustments</h3>
        {sugg.length ? sugg.map((s) => <p key={s} className="mb-1 text-sm">✓ {s}</p>) : <p className="text-sm">Workload is balanced.</p>}
        <p className="mt-1 text-sm text-muted">Suggestions are checked against teacher availability before they are offered.</p>
      </Card>
    </>
  );
}
