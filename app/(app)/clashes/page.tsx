'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import * as E from '@/lib/engine';
import { useStore } from '@/components/store';
import { PageHead, Chip, Btn, Tabs, Modal, DataList } from '@/components/ui';
import { Card } from '@/components/bits';
import { hardMsg, KIND, SOFTKIND, fmtAt } from '@/lib/helpers';
const { SEC, SUB, TCH, secLabel, secBase, ukName, DAYS, fmt } = E as any;

export default function Clashes() {
  const { S, V, me, isAdmin, act, pushUndo, setUi, toast } = useStore();
  const router = useRouter();
  const [tab, setTab] = useState('hard'); const [detail, setDetail] = useState<any>(null); const [alt, setAlt] = useState<any>(null);
  if (!S || !V) return null;
  const canFix = isAdmin || me.role === 'coord';
  const L = (u: any) => secBase(SEC(u.sec));
  const showAlt = async (h: any) => { const r = await act('clash.alts', { id: h.id }); if (r && !r.failed) setAlt({ h, ...r }); };
  const hardCols = [
    { key: 'k', label: 'Type', render: (h: any) => <Chip tone="bad">{KIND[h.kind]}</Chip> },
    { key: 't', label: 'Teacher / lab', primary: true, render: (h: any) => <b>{h.kind === 'teacher' || h.kind === 'avail' || h.kind === 'max' || h.kind === 'week' ? TCH(h.t)?.name : h.kind === 'room' ? h.room : secLabel(SEC(h.r.sec))}</b> },
    { key: 'c', label: 'Class & section', render: (h: any) => h.a ? [h.a, h.b].filter(Boolean).map((u: any, i: number) => <div key={i}><Chip tone="info">{ukName(SEC(u.sec).uk)}</Chip> {L(u)}</div>) : <span className="text-sm">{hardMsg(h)}</span> },
    { key: 'd', label: 'Day', render: (h: any) => h.a ? DAYS[h.d] : '' },
    { key: 'p', label: 'Period', render: (h: any) => h.a ? [h.a, h.b].filter(Boolean).map((u: any, i: number) => <div key={i}>P{u.p + 1}</div>) : '' },
    { key: 'tm', label: 'Time', render: (h: any) => h.x ? `${fmt(h.x.s)}–${fmt(h.x.e)}` : '' },
    { key: 's', label: 'Subject', render: (h: any) => h.a ? [h.a, h.b].filter(Boolean).map((u: any, i: number) => <div key={i}>{SUB(u.sub).name}</div>) : '' },
  ];
  return (
    <>
      <PageHead title="Clash Detection" desc="All School and College schedules are checked together against the hard rules.">
        {canFix && <Btn variant="pri" icon="wand" onClick={async () => { pushUndo(S.sections.map((s: any) => s.id)); const r = await act('clash.auto', {}, { quiet: true }); if (r && !r.failed) toast(r.fixed ? `Auto-resolved ${r.fixed} conflict${r.fixed > 1 ? 's' : ''}.` : 'Nothing could be moved automatically. Use Alternatives on each conflict.', r.fixed ? 'ok' : 'bad'); }}>Auto-resolve</Btn>}
      </PageHead>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Chip tone={V.hard.length ? 'bad' : 'ok'}>{V.hard.length} hard</Chip><Chip tone="warn">{V.soft.length} soft</Chip>
        <span className="text-sm text-muted">{V.nT} teacher clashes · {V.nR} lab conflicts · {V.short} unassigned periods</span>
      </div>
      <Tabs items={[['hard', 'Hard conflicts'], ['soft', 'Soft warnings'], ['hist', 'Clash history']]} value={tab} onChange={setTab} />
      {tab === 'hard' && (V.hard.length ? (
        <Card flat className="overflow-hidden">
          <DataList rows={V.hard} rowKey={(h: any) => h.id} cols={hardCols}
            actions={(h: any) => <>
              {(h.kind === 'teacher' || h.kind === 'room') && <Btn sm onClick={() => setDetail(h)}>Details</Btn>}
              {['teacher', 'room', 'avail'].includes(h.kind) && canFix && <Btn sm variant="pri" onClick={() => showAlt(h)}>Alternatives</Btn>}
              {h.kind === 'req' && isAdmin && <Btn sm variant="pri" onClick={async () => { const r = await act('tt.fill', { req: h.r.id }, { quiet: true }); if (r && !r.failed) toast(r.left ? `Placed ${r.placed}. ${r.why}` : `Placed ${r.placed} period${r.placed === 1 ? '' : 's'}.`, r.left ? 'bad' : 'ok'); }}>Place missing</Btn>}
            </>} />
        </Card>
      ) : <Card><p><Chip tone="ok">Clash-free</Chip> All hard rules pass for every School and College section. The timetable can go to approval.</p></Card>)}
      {tab === 'soft' && (
        <>
          <Card flat className="overflow-hidden">
            <DataList rows={V.soft} rowKey={(w: any, ) => w.msg + (w.t || '')} empty="No soft warnings."
              cols={[{ key: 'k', label: 'Type', render: (w: any) => <Chip tone="warn">{SOFTKIND[w.kind]}</Chip> }, { key: 'm', label: 'Warning', primary: true, render: (w: any) => <span className="font-normal">{w.msg}</span> }]}
              actions={(w: any) => w.t && ['admin', 'mgmt'].includes(me.role) ? <Btn sm onClick={() => { setUi({ ttT: w.t, ttTab: 'one' }); router.push('/teacher-tt'); }}>View teacher</Btn> : null} />
          </Card>
          <p className="mt-2 text-sm text-muted">Soft warnings never block publishing. Use Optimize in the generator to reduce them.</p>
        </>
      )}
      {tab === 'hist' && (
        <Card flat className="overflow-hidden">
          <DataList rows={S.clashLog} rowKey={(l: any) => l.id + l.at} empty="No history."
            cols={[{ key: 'a', label: 'Detected', render: (l: any) => <span className="text-xs">{fmtAt(l.at)}</span> }, { key: 'k', label: 'Type', render: (l: any) => KIND[l.kind] }, { key: 'm', label: 'Description', primary: true, render: (l: any) => <span className="font-normal">{l.msg}</span> },
              { key: 's', label: 'State', render: (l: any) => <Chip tone={l.state === 'Resolved' ? 'ok' : 'bad'}>{l.state}{l.res ? ' ' + fmtAt(l.res) : ''}</Chip> }]} />
        </Card>
      )}
      {detail && (
        <Modal wide title={KIND[detail.kind]} onClose={() => setDetail(null)} footer={<><Btn variant="ghost" onClick={() => setDetail(null)}>Close</Btn>{canFix && <Btn variant="pri" onClick={() => { const h = detail; setDetail(null); showAlt(h); }}>Find alternatives</Btn>}</>}>
          <p className="mb-3 font-semibold">{hardMsg(detail)}</p>
          <div className="overflow-x-auto"><table className="tbl"><thead><tr><th>Timetable</th><th>Class</th><th>Period</th><th>Subject</th><th>Lab</th></tr></thead><tbody>
            {[detail.a, detail.b].filter(Boolean).map((u: any, i: number) => <tr key={i}><td>{ukName(SEC(u.sec).uk)}</td><td>{secLabel(SEC(u.sec))}</td><td>P{u.p + 1}</td><td>{SUB(u.sub).name}</td><td>{u.room || '–'}</td></tr>)}
          </tbody></table></div>
          <p className="mt-2 text-sm text-muted">Hard conflict: a timetable with this cannot be approved.</p>
        </Modal>
      )}
      {alt && (() => { const u = alt.u, secId = u.sec; return (
        <Modal wide title={`Fix: ${SUB(u.sub).name} · ${secLabel(SEC(secId))}`} onClose={() => setAlt(null)}>
          <p className="mb-2 text-sm">Moving this period ({DAYS[u.d]} P{u.p + 1}). Valid alternatives keep every hard rule.</p>
          <div className="grid gap-2">
            {alt.alts.map((a: any) => <div key={a.d + '-' + a.p} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2.5"><span className="text-sm">Move to <b>{DAYS[a.d]} period {a.p + 1}</b> ({a.time})</span>
              <Btn sm variant="pri" onClick={async () => { pushUndo([secId]); const r = await act('tt.move', { sec: secId, d1: u.d, p1: u.p, d2: a.d, p2: a.p, label: `moved to ${DAYS[a.d]} period ${a.p + 1}` }, { ok: 'Period moved.' }); if (r && !r.failed) setAlt(null); }}>Apply</Btn></div>)}
            {!alt.alts.length && <p className="text-sm text-muted">No free slot exists for this period.</p>}
          </div>
          <h3 className="mb-2 mt-4 text-sm font-semibold">Other teachers free at this time</h3>
          <div className="grid gap-2">
            {alt.teachers.map((t: any) => <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2.5"><span className="text-sm">{t.name} ({t.w}/{t.max} periods)</span>
              <Btn sm onClick={async () => { pushUndo([secId]); const r = await act('tt.set', { sec: secId, d: u.d, p: u.p, k: u.k || 0, patch: { t: t.id } }, { ok: 'Teacher changed.' }); if (r && !r.failed) setAlt(null); }}>Assign</Btn></div>)}
            {!alt.teachers.length && <p className="text-sm text-muted">No other qualified teacher is free in this period.</p>}
          </div>
        </Modal>); })()}
    </>
  );
}
