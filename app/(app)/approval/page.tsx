'use client';
import { useState } from 'react';
import Link from 'next/link';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, DataList, Confirm, Modal } from '@/components/ui';
import { Card, statusTone } from '@/components/bits';
import { completion, fmtAt } from '@/lib/helpers';
const { SEC, UKS, ukName } = E as any;
const FLOW = ['Draft', 'Generated', 'Under Review', 'Approved', 'Published', 'Archived'];
const NEXT: any = { Draft: 'Mark as generated', Generated: 'Send for review', 'Under Review': 'Approve', Approved: 'Publish', Published: 'Archive' };

export default function Approval() {
  const { S, V, isAdmin, act } = useStore();
  const [cmp, setCmp] = useState<any>(null); const [rest, setRest] = useState<any>(null);
  if (!S || !V) return null;
  const versions = S.versions.slice(0, 12);
  return (
    <>
      <PageHead title="Approval & Versions" desc="Generate → Validate → Review → Approve → Publish. Nothing with a hard conflict can pass." />
      <div className="grid gap-4 md:grid-cols-2">
        {UKS.map((sc: string) => {
          const st = S.status[sc], i = FLOW.indexOf(st), next = NEXT[st];
          const hard = V.hard.filter((h: any) => h.secs.some((x: string) => SEC(x) && SEC(x).uk === sc) || (h.kind !== 'req' && !h.secs.length)).length;
          const comp = completion(sc), done = comp >= 100;
          const can = isAdmin && next && st !== 'Draft' && (st === 'Generated' || (!hard && done));
          return (
            <Card key={sc}>
              <div className="flex items-center justify-between gap-2"><h3 className="text-base font-semibold">{ukName(sc)} timetable</h3><Chip tone={statusTone(st)}>{st}</Chip></div>
              <ol className="my-3 flex flex-wrap gap-1 text-xs">{FLOW.slice(0, 5).map((f, j) => <li key={f} className={'rounded-full px-2.5 py-1 ' + (j < i ? 'bg-ok-soft text-ok' : j === i ? 'bg-accent text-accent-ink font-semibold' : 'bg-surface2 text-muted')}>{f}</li>)}</ol>
              <p className="flex flex-wrap gap-1.5 text-sm">{hard ? <Chip tone="bad">{hard} hard conflicts</Chip> : <Chip tone="ok">Clash-free</Chip>}<Chip tone={done ? 'ok' : 'bad'}>{comp}% complete</Chip>{S.pubAt[sc] && <Chip tone="ok">Published {fmtAt(S.pubAt[sc])}</Chip>}</p>
              {(st === 'Under Review' || st === 'Approved') && (hard || !done) && <p className="mt-2 text-sm">{hard ? 'Resolve every hard conflict before approving.' : 'Every required period must be placed before approving.'}</p>}
              {st === 'Draft' && <p className="mt-2 text-sm text-muted">Run the generator to move this timetable forward.</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {next && isAdmin && st !== 'Draft' && <Btn variant="pri" disabled={!can} onClick={() => act('approval.advance', { uk: sc })}>{next}</Btn>}
                <Link href="/clashes" className="btn">View conflicts</Link>
              </div>
            </Card>
          );
        })}
      </div>
      <Card flat className="mt-4 overflow-hidden">
        <DataList rows={versions} rowKey={(v: any) => String(v.id)} empty="No versions yet."
          cols={[
            { key: 'v', label: 'Version', primary: true, render: (v: any) => 'v' + v.id }, { key: 's', label: 'Timetable', render: (v: any) => ukName(v.uk) },
            { key: 'l', label: 'Change', render: (v: any) => v.label }, { key: 'b', label: 'By', render: (v: any) => v.by },
            { key: 'a', label: 'When', render: (v: any) => <span className="text-xs">{fmtAt(v.at)}</span> }, { key: 'st', label: 'Status', render: (v: any) => <Chip>{v.status}</Chip> },
          ]}
          actions={(v: any) => <><Btn sm onClick={async () => { const r = await act('version.compare', { id: v.id }); if (r && !r.failed) setCmp(r.compare); }}>Compare</Btn>{isAdmin && <Btn sm variant="del" icon="undo" onClick={() => setRest(v)}>Restore</Btn>}</>} />
      </Card>
      <Card className="mt-4">
        <h3 className="mb-2 text-base font-semibold">Change log</h3>
        {S.changes.slice(0, 10).map((c: any, i: number) => <p key={i} className="mb-2 text-sm"><span className="text-muted">{fmtAt(c.at)} · {c.by}</span><br />{c.msg}</p>)}
        {!S.changes.length && <p className="text-sm text-muted">No manual changes yet.</p>}
      </Card>
      {cmp && <Modal wide title={`Compare v${cmp.id} with the current timetable`} onClose={() => setCmp(null)} footer={<Btn onClick={() => setCmp(null)}>Close</Btn>}>
        <p className="mb-2 text-sm"><b>{cmp.total}</b> period{cmp.total === 1 ? '' : 's'} differ.</p>
        <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Section</th><th className="num">Periods changed</th></tr></thead><tbody>{cmp.rows.map((r: any) => <tr key={r.sec}><td>{r.sec}</td><td className="num">{r.changed}</td></tr>)}</tbody></table></div></Modal>}
      {rest && <Confirm title="Restore this version?" danger ok="Restore" onClose={() => setRest(null)} onOk={async () => { const v = rest; setRest(null); await act('version.restore', { id: v.id }); }}>
        Restore <b>v{rest.id}</b> ({rest.label}) for {ukName(rest.uk)}? The current timetable is saved as a new version first, and the status returns to Under Review.</Confirm>}
    </>
  );
}
