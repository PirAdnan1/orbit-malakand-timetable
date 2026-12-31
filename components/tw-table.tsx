'use client';
import React from 'react';
import { twModel } from '@/lib/tw';
export function TWTable({ m }: { m: ReturnType<typeof twModel> }) {
  if (!m.np) return <div className="p-4 text-muted">No working day matches this selection.</div>;
  return (
    <div className="overflow-x-auto">
      <table className="tt tw">
        <thead><tr>
          <th className="dn" style={{ width: 40 }}>No.</th><th style={{ minWidth: 150, textAlign: 'left' }}>Teacher</th>
          {m.heads.map((x, p) => <React.Fragment key={p}>{p === m.after && <th className="bk" rowSpan={2}><span>Break</span></th>}<th>Period {p + 1}<small>{x.join(' / ')}</small></th></React.Fragment>)}
          <th className="dn" style={{ width: 60 }}>Total</th>
        </tr></thead>
        <tbody>
          {m.rows.map((r: any, i: number) => (
            <tr key={r.t.id}>
              <td className="dn">{i + 1}</td>
              <th style={{ textAlign: 'left', background: 'var(--surface)', fontWeight: 600 }}>{r.t.name}<small>{r.t.dept || ''}{m.wg === 'both' ? ' · ' + r.t.gender : ''}</small></th>
              {r.cells.map((it: any[], p: number) => (
                <React.Fragment key={p}>{p === m.after && <td className="bkc" />}
                  {!it.length ? <td className="slot free">Free</td>
                    : it.length === 1 ? <td className="slot" style={{ ['--h' as any]: it[0].h } as any}><b>{it[0].cls}</b><span>{it[0].sub}</span></td>
                      : <td className="slot par">{it.map((x, k) => <div key={k} className="pp" style={{ ['--h' as any]: x.h } as any}><b>{x.cls}</b><span>{x.sub}</span></div>)}</td>}
                </React.Fragment>
              ))}
              <td className="dn">{r.tot}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
