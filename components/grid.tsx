'use client';
import React, { useState } from 'react';
import * as E from '@/lib/engine';
import { useStore } from './store';
import { Icon } from './icons';
import { hue } from '@/lib/helpers';
const { SEC, SUB, TCH, DAYS, fmt, tm, dayOn, dayP, friDiff, ents } = E as any;

export type Sel = { sec: string; d: number; p: number } | null;
export function Legend() {
  const { S } = useStore();
  return <div className="legend no-print mb-2.5 flex flex-wrap gap-1.5">{S.subjects.map((s: any) => <span key={s.id} className="chip"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: `hsl(${s.hue} 55% 55%)` }} />{s.name}</span>)}</div>;
}

/** Weekly grid of one class section. Read-only unless `edit` is set. */
export function TTGrid({ id, edit, sel, onCell, onDrop }: { id: string; edit?: boolean; sel?: Sel; onCell?: (d: number, p: number) => void; onDrop?: (from: { d: number; p: number }, to: { d: number; p: number }) => void }) {
  const { S, V } = useStore();
  const [drag, setDrag] = useState<{ d: number; p: number } | null>(null);
  const [over, setOver] = useState('');
  const sec = SEC(id); if (!sec) return null;
  const sc = sec.uk, T = tm(sc), c = S.cfg[sc];
  return (
    <div className="overflow-x-auto">
      <table className="tt">
        <thead>
          <tr>
            <th className="dn" rowSpan={2}>Day</th>
            {Array.from({ length: c.n }, (_, i) => <React.Fragment key={i}>{i === c.after && <th className="bk" rowSpan={2}><span>Break</span></th>}<th>Period {i + 1}</th></React.Fragment>)}
          </tr>
          <tr>{Array.from({ length: c.n }, (_, i) => <th key={i}>{fmt(T.slots[i].s)}–{fmt(T.slots[i].e)}<small>{T.slots[i].d} min</small></th>)}</tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4, 5].filter((d) => dayOn(sc, d)).map((d) => {
            const F = d === 4 && friDiff(sc) ? tm(sc, 4) : null;
            return (
              <React.Fragment key={d}>
                {F && <tr className="frt"><th className="dn">Fri times</th>{Array.from({ length: c.n }, (_, p) => <React.Fragment key={p}>{p === c.after && <td className="bkc" />}<td>{F.slots[p] ? `${fmt(F.slots[p].s)}–${fmt(F.slots[p].e)}` : ''}</td></React.Fragment>)}</tr>}
                <tr>
                  <th className="dn">{DAYS[d]}</th>
                  {Array.from({ length: c.n }, (_, p) => {
                    const brk = p === c.after ? <td className="bkc" /> : null;
                    if (p >= dayP(sc, d)) return <React.Fragment key={p}>{brk}<td className="slot off">–</td></React.Fragment>;
                    const e = S.tt[id][d][p];
                    if (e && e.pos) return null;
                    const key = `${d}|${p}`;
                    const hand = edit ? { onClick: () => e && onCell?.(d, p), tabIndex: e ? 0 : -1, onKeyDown: (ev: React.KeyboardEvent) => { if ((ev.key === 'Enter' || ev.key === ' ') && e) { ev.preventDefault(); onCell?.(d, p); } },
                      onDragOver: (ev: React.DragEvent) => { if (drag) { ev.preventDefault(); setOver(key); } }, onDragLeave: () => setOver(''),
                      onDrop: (ev: React.DragEvent) => { ev.preventDefault(); setOver(''); if (drag && (drag.d !== d || drag.p !== p)) onDrop?.(drag, { d, p }); setDrag(null); } } : {};
                    if (!e) return <React.Fragment key={p}>{brk}<td className={'slot free' + (over === key ? ' over' : '')} {...hand}>Free</td></React.Fragment>;
                    const len = e.len || 1, en = ents(e), par = en.length > 1;
                    const isSel = sel && sel.sec === id && sel.d === d && sel.p === p;
                    const cl = V && V.cells.has(`${id}|${d}|${p}`);
                    return (
                      <React.Fragment key={p}>{brk}
                        <td colSpan={len} {...hand} draggable={edit && !e.lock && len === 1 ? true : undefined}
                          onDragStart={edit ? (ev) => { setDrag({ d, p }); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', 'p'); } catch {} } : undefined}
                          onDragEnd={() => { setDrag(null); setOver(''); }}
                          className={'slot' + (edit ? ' can' : '') + (par ? ' par' : '') + (isSel ? ' sel' : '') + (cl ? ' clash' : '') + (over === key ? ' over' : '')}
                          style={par ? undefined : ({ ['--h' as any]: hue(e.sub) } as any)} aria-label={edit ? `${en.map((x: any) => SUB(x.sub).name).join(' and ')}, ${DAYS[d]} period ${p + 1}` : undefined}>
                          {par ? en.map((x: any, i: number) => <div key={i} className="pp" style={{ ['--h' as any]: hue(x.sub) } as any}><b>{SUB(x.sub).name}</b><span>{TCH(x.t)?.name}{x.room && len > 1 ? ' · ' + x.room : ''}</span></div>)
                            : <><b>{SUB(e.sub).name}</b><span>{TCH(e.t)?.name}</span></>}
                          {e.lock && <i className="lk"><Icon n="lock" size={12} /></i>}
                          {!par && len > 1 && e.room && <i className="lab">{e.room}</i>}
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** One day, every class of a timetable in one table. Drag a lesson to another period of the same class. */
export function DayMatrix({ uk, ids, d, sel, onCell, onDrop }: { uk: string; ids: string[]; d: number; sel?: Sel; onCell?: (id: string, d: number, p: number) => void; onDrop?: (id: string, from: { d: number; p: number }, to: { d: number; p: number }) => void }) {
  const { S, V, toast } = useStore();
  const [drag, setDrag] = useState<{ id: string; p: number } | null>(null);
  const [over, setOver] = useState('');
  const c = S.cfg[uk], T = tm(uk, d), np = dayP(uk, d);
  return (
    <div className="overflow-x-auto">
      <table className="tt">
        <thead>
          <tr><th className="dn" rowSpan={2}>Class</th>{Array.from({ length: c.n }, (_, i) => <React.Fragment key={i}>{i === c.after && <th className="bk" rowSpan={2}><span>Break</span></th>}<th>Period {i + 1}</th></React.Fragment>)}</tr>
          <tr>{Array.from({ length: c.n }, (_, i) => <th key={i}>{T.slots[i] ? `${fmt(T.slots[i].s)}–${fmt(T.slots[i].e)}` : ''}</th>)}</tr>
        </thead>
        <tbody>
          {ids.map((id) => (
            <tr key={id}>
              <th className="dn whitespace-nowrap">{E.secBase(SEC(id))}</th>
              {Array.from({ length: c.n }, (_, p) => {
                const brk = p === c.after ? <td className="bkc" /> : null;
                if (p >= np) return <React.Fragment key={p}>{brk}<td className="slot off">–</td></React.Fragment>;
                const e = S.tt[id][d][p];
                if (e && e.pos) return null;
                const key = `${id}|${p}`;
                const tgt = {
                  onDragOver: (ev: React.DragEvent) => { if (drag && drag.id === id) { ev.preventDefault(); setOver(key); } }, onDragLeave: () => setOver(''),
                  onDrop: (ev: React.DragEvent) => { ev.preventDefault(); setOver(''); if (drag && drag.id !== id) toast('A lesson can only move within its own class. Drop it on the same row.', 'bad'); else if (drag && drag.p !== p) onDrop?.(id, { d, p: drag.p }, { d, p }); setDrag(null); },
                };
                if (!e) return <React.Fragment key={p}>{brk}<td className={'slot free' + (over === key ? ' over' : '')} {...tgt}>Free</td></React.Fragment>;
                const en = ents(e), par = en.length > 1, len = e.len || 1;
                const isSel = sel && sel.sec === id && sel.d === d && sel.p === p, cl = V && V.cells.has(`${id}|${d}|${p}`);
                return (
                  <React.Fragment key={p}>{brk}
                    <td colSpan={len} {...tgt} tabIndex={0} onClick={() => onCell?.(id, d, p)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onCell?.(id, d, p); } }}
                      draggable={!e.lock && len === 1 ? true : undefined}
                      onDragStart={(ev) => { setDrag({ id, p }); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', 'p'); } catch {} }}
                      onDragEnd={() => { setDrag(null); setOver(''); }}
                      className={'slot can' + (par ? ' par' : '') + (isSel ? ' sel' : '') + (cl ? ' clash' : '') + (over === key ? ' over' : '')}
                      style={par ? undefined : ({ ['--h' as any]: hue(e.sub) } as any)}>
                      {par ? en.map((x: any, i: number) => <div key={i} className="pp" style={{ ['--h' as any]: hue(x.sub) } as any}><b>{SUB(x.sub).name}</b><span>{TCH(x.t)?.name}</span></div>)
                        : <><b>{SUB(e.sub).name}</b><span>{TCH(e.t)?.name}</span></>}
                      {e.lock && <i className="lk"><Icon n="lock" size={12} /></i>}
                    </td>
                  </React.Fragment>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
