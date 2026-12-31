/* eslint-disable */
import * as E from '@/lib/engine';
import { hue } from '@/lib/helpers';
const { UKS, isComb, dayOn, dayP, tm, fmt, ents, secShort, SUB } = E as any;
const scOf = (u: string) => u.split('-')[0], wOf = (u: string) => u.split('-')[1];
export const TWSC: [string, string][] = [['school', 'School'], ['college', 'College'], ['primary', 'Primary'], ['early', 'Early'], ['both', 'All sections']];
export const TWW: [string, string][] = [['Male', 'Male'], ['Female', 'Female'], ['both', 'Male + Female']];

/** Teacher-wise matrix: every teacher against every period of one day. */
export function twModel(sc: string, wg: string, day: number) {
  const S = E.S as any;
  const uks = UKS.filter((u: string) => (sc === 'both' || scOf(u) === sc) && (wg === 'both' || isComb(u) || wOf(u) === wg));
  let d = day;
  if (!uks.some((u: string) => dayOn(u, d))) { const f = [0, 1, 2, 3, 4, 5].find((x) => uks.some((u: string) => dayOn(u, x))); d = f === undefined ? 0 : f; }
  const on = uks.filter((u: string) => dayOn(u, d));
  const np = Math.max(0, ...on.map((u: string) => dayP(u, d)));
  const after = on.length ? S.cfg[on[0]].after : 4;
  const heads = Array.from({ length: np }, (_, p) => {
    const set: string[] = [];
    on.forEach((u: string) => { const s = tm(u, d).slots[p]; if (s && p < dayP(u, d)) { const x = fmt(s.s) + '-' + fmt(s.e); if (!set.includes(x)) set.push(x); } });
    return set;
  });
  const T = S.teachers.filter((t: any) => (wg === 'both' || t.gender === wg) && (sc === 'both' || t.scope === 'Both' || t.scope.toLowerCase() === sc));
  const sfx = (s: any) => (wg === 'both' && s.wing !== 'Combined' ? ' (' + s.wing[0] + ')' : '') + (sc === 'both' ? ' · ' + ({ school: 'Sch', college: 'Col', primary: 'Pri', early: 'Ear' } as any)[s.scope] : '');
  const rows = T.map((t: any) => {
    const cells: any[][] = []; let tot = 0;
    for (let p = 0; p < np; p++) {
      const it: any[] = [];
      for (const s of S.sections) {
        if (!uks.includes(s.uk) || !dayOn(s.uk, d) || p >= dayP(s.uk, d)) continue;
        const c = S.tt[s.id][d][p], e = ents(c).find((x: any) => x.t === t.id);
        if (e) it.push({ cls: secShort(s) + sfx(s), sub: SUB(e.sub).name, h: hue(e.sub) });
      }
      tot += it.length; cells.push(it);
    }
    return { t, cells, tot };
  });
  return { sc, wg, d, uks: on, np, after, heads, rows, days: [0, 1, 2, 3, 4, 5].filter((x) => uks.some((u: string) => dayOn(u, x))) };
}
export const twTitle = (sc: string, wg: string) => `Teacher-wise Timetable · ${TWSC.find((x) => x[0] === sc)?.[1]} · ${wg === 'both' ? 'Male + Female' : wg}`;
