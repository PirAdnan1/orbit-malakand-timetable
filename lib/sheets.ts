/* eslint-disable */
import * as E from '@/lib/engine';
import { hue, fmtAt } from '@/lib/helpers';
import { twModel, TWSC } from '@/lib/tw';
const { UKS, SEC, SUB, TCH, ents, tm, fmt, dayOn, dayP, friDiff, secsOf, secLabel, secShort, tstats, isComb, SCN, rotOf, teacherUks } = E as any;
const esc = (s: any) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);
const scOf = (u: string) => u.split('-')[0], wOf = (u: string) => u.split('-')[1];
export const FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LOGO = '/logo.jpg';
const yr4 = () => (String((E.S as any).year).match(/\d{4}/) || [String(new Date().getFullYear())])[0];
const ord = (s: string) => esc(s).replace(/(\d+)(st|nd|rd|th)\b/gi, '$1<sup>$2</sup>');
const clsNo = (c: string) => parseInt(String(c).replace(/\D/g, '')) || 0;
const sortSecs = (a: any[]) => a.slice().sort((x, y) => clsNo(y.cls) - clsNo(x.cls));
const verOf = (sc: string) => ((E.S as any).versions.find((v: any) => v.uk === sc) || { id: 1 }).id;
const printed = () => fmtAt(new Date().toISOString());
type Ctx = { paper: string; hard: number };

const pcell = (e: any, len?: number) => ({ h: hue(e.sub), parts: ents(e).map((x: any) => ({ h: hue(x.sub), a: esc(SUB(x.sub).name), b: esc(TCH(x.t).name) + (x.room ? ' · ' + esc(x.room) : '') })), len: len || e.len || 1 });
const SD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayRange = (a: number[]) => { const o: string[] = []; let i = 0; while (i < a.length) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; o.push(j > i ? SD[a[i]] + '-' + SD[a[j]] : SD[a[i]]); i = j + 1; } return o.join(', '); };
/** Day-wise rotation: one class, one period slot, different subjects on different days -> one combined cell with every subject and teacher. */
function rotCell(id: string, p: number, e: any) {
  const S = E.S as any, rq = S.reqs.find((r: any) => r.sec === id && r.rot && r.sub === e.sub && !(e.alts && e.alts.length)); if (!rq) return null;
  const subs: string[] = rotOf(rq).map((r: any) => r.sub), got: any = {};
  for (let d = 0; d < 6; d++) { const c = S.tt[id][d][p]; if (!c || c.len > 1 || (c.alts && c.alts.length) || !subs.includes(c.sub)) continue; const g = got[c.sub] || (got[c.sub] = { t: new Set(), d: [] }); g.t.add(c.t); g.d.push(d); }
  const ks = subs.filter((s) => got[s]); if (ks.length < 2) return null;
  return { h: hue(ks[0]), len: 1, parts: ks.map((s) => ({ h: hue(s), a: esc(SUB(s).name), b: [...got[s].t].map((t: any) => esc(TCH(t).name)).join(', ') + ' (' + dayRange(got[s].d) + ')' })), comb: true };
}
function rowCells(id: string, d: number, sc: string, ft?: boolean, merge?: boolean) {
  const S = E.S as any, out: any[] = [], T = tm(sc, d), fr = ft && d === 4 && friDiff(sc);
  for (let p = 0; p < S.cfg[sc].n; p++) {
    if (p >= dayP(sc, d)) { out.push({ off: 1 }); continue; }
    const e = S.tt[id][d][p]; if (e && e.pos) { out.push({ skip: 1 }); continue; }
    const c: any = e ? ((merge && rotCell(id, p, e)) || pcell(e)) : {};
    if (fr) { const l = e ? e.len || 1 : 1, a = T.slots[p], b = T.slots[p + l - 1]; if (a && b) c.ft = `${fmt(a.s)}-${fmt(b.e)}`; }
    out.push(c);
  }
  return out;
}
function sheet(o: any, x: Ctx) {
  const wt = (r: any) => (r.cells.some((c: any) => c.parts && c.parts.length > 1) ? 1.7 : 1) + (r.cells.some((c: any) => c.ft) ? (r.cells.some((c: any) => c.parts && c.parts.length > 1) ? 0.6 : 0.3) : 0);
  const W = o.rows.reduce((a: number, r: any) => a + wt(r), 0), R = o.rows.length, rh = Math.min(4.6, 44 / Math.max(W, 1)), fs0 = Math.max(0.72, Math.min(1.3, rh * 0.36));
  // first column is only as wide as the longest class/teacher name; the saved width goes to the periods
  const plain = (s: string) => String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
  const mxL = Math.max(...o.rows.map((r: any) => plain(r.lab).length)), mxS = Math.max(...o.rows.map((r: any) => plain(r.sub || '').length));
  let fs = fs0, lw = 14;
  for (let i = 0; i < 4; i++) { // width and font depend on each other: settle them together
    lw = Math.min(16, Math.max(6.5, Math.max(mxL * 0.68 * fs * 1.25, mxS * 0.52 * fs * 0.9, plain(o.corner).length * 0.62 * 2.1) + 1.6));
    fs = Math.min(1.45, fs0 * (1 + Math.max(0, 14 - lw) / 50));
  }
  const stamp = o.status && o.status !== 'Published' ? `<div class="sstamp">${esc(o.status.toUpperCase())}</div>` : '';
  let cg = `<col style="width:${lw.toFixed(2)}cqw">`, h1 = `<tr><th class="sg" rowspan="2">${o.corner}</th>`, h2 = '<tr>', body = ''; const TT = o.tot ? 1 : 0;
  o.heads.forEach((h: any, p: number) => { if (p === o.after) { cg += '<col style="width:6.8cqw">'; h1 += '<th class="sh">Break</th>'; h2 += `<th class="st">${o.brk}</th>`; } cg += '<col>'; h1 += `<th class="sh">${h.n}</th>`; h2 += `<th class="st">${h.t}</th>`; });
  if (TT) { cg += '<col style="width:5cqw">'; h1 += '<th class="sh" rowspan="2">Total</th>'; }
  o.rows.forEach((r: any, ri: number) => {
    body += `<tr style="height:${(rh * wt(r)).toFixed(2)}cqw"><td class="sl">${r.lab}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</td>`;
    r.cells.forEach((c: any, p: number) => {
      if (p === o.after && ri === 0) body += `<td class="sb" rowspan="${R}"><span>Break Time</span></td>`;
      if (c.skip) return; if (c.off) { body += '<td class="so">–</td>'; return; }
      const fe = c.ft ? `<em class="ft">${c.ft}</em>` : '';
      if (c.free) { body += '<td class="sfree">Free</td>'; return; }
      if (!c.parts && !c.a) { body += c.ft ? `<td colspan="${c.len || 1}">${fe}</td>` : '<td></td>'; return; }
      const sty = (h: number) => `background:hsl(${h} 60% 91%);box-shadow:inset .3cqw 0 0 hsl(${h} 52% 48%)`;
      if (c.comb) body += `<td colspan="${c.len}" class="scomb" style="${sty(c.h)}"><b>${c.parts.map((q: any) => q.a).join(' / ')}</b>${c.parts.map((q: any) => `<i>${q.b}</i>`).join('')}${fe}</td>`;
      else if (c.parts) body += c.parts.length > 1 ? `<td colspan="${c.len}" class="spar">${c.parts.map((q: any) => `<div style="${sty(q.h)}"><b>${q.a}</b><i>${q.b}</i></div>`).join('')}${fe}</td>` : `<td colspan="${c.len}" style="${sty(c.h)}"><b>${c.parts[0].a}</b><i>${c.parts[0].b}</i>${fe}</td>`;
      else body += `<td colspan="${c.len}" style="${sty(c.h)}"><b>${c.a}</b><i>${c.b}</i>${fe}</td>`;
    });
    if (TT) body += `<td class="sl" style="text-align:center">${o.tot[ri]}</td>`;
    body += '</tr>';
  });
  return `<div class="swrap" style="--pw:${x.paper === 'A3' ? '420mm' : '297mm'}"><div class="sheet" style="--fs:${fs}cqw">${stamp}<img class="slogo" src="${LOGO}" alt="The Orbit School &amp; College Malakand"><h2 class="stt">${esc(o.title)}</h2><table class="stab"><colgroup>${cg}</colgroup><thead>${h1}</tr>${h2}</tr></thead><tbody>${body}</tbody></table><div class="sfoot"><span>${o.foot}</span><span>${x.hard ? 'Contains unresolved conflicts' : 'Clash-free'}</span></div></div></div>`;
}
const heads = (sc: string, d?: number) => tm(sc, d || 0).slots.map((s: any, i: number) => ({ n: i + 1, t: `${fmt(s.s)}-${fmt(s.e)}` }));
const foot = (sc: string) => `Academic year ${esc((E.S as any).year)} · Version ${verOf(sc)} · Printed ${printed()}`;

export function overallSheet(sc: string, day: number, x: Ctx) {
  const S = E.S as any, c = S.cfg[sc], T = tm(sc, day);
  return sheet({ title: `Timetable for ${SCN[scOf(sc)]} Section ${yr4()}${isComb(sc) ? '' : ' (' + wOf(sc) + ')'}`, status: S.status[sc], corner: 'Grade', heads: heads(sc, day), after: c.after, brk: `${fmt(T.brk.s)}-${fmt(T.brk.e)}`,
    rows: sortSecs(secsOf(sc)).map((s: any) => ({ lab: ord(`${s.cls} ${s.name}`), sub: s.group, cells: rowCells(s.id, day, sc, false, true) })), foot: foot(sc) }, x);
}
export function classSheet(id: string, x: Ctx) {
  const S = E.S as any, s = SEC(id), sc = s.uk, c = S.cfg[sc], T = tm(sc, 0), rows: any[] = [];
  for (let d = 0; d < 6; d++) if (dayOn(sc, d)) rows.push({ lab: FULL[d], cells: rowCells(id, d, sc, true) });
  return sheet({ title: `Timetable for ${secLabel(s)} ${yr4()}`, status: S.status[sc], corner: 'Day', heads: heads(sc), after: c.after, brk: `${fmt(T.brk.s)}-${fmt(T.brk.e)}`, rows, foot: foot(sc) }, x);
}
export function teacherSheet(tid: string, x: Ctx) {
  const S = E.S as any, t = TCH(tid), uks: string[] = teacherUks(t), mx = Math.max(...uks.map((u) => S.cfg[u].n)), rows: any[] = [];
  const rng = (u: string, dd: number, i: number) => { const a = tm(u, dd).slots[i]; return a ? `${fmt(a.s)}-${fmt(a.e)}` : ''; };
  const uniq = (f: (u: string) => string, sep: string) => { const set: string[] = []; uks.forEach((u) => { const v = f(u); if (v && !set.includes(v)) set.push(v); }); return set.join(sep); };
  const hd = Array.from({ length: mx }, (_, i) => ({ n: i + 1, t: uniq((u) => rng(u, 0, i), '<br>') }));
  const ftT = (p: number) => uniq((u) => rng(u, 4, p), ' / ');
  const ftS = (sec: any, p: number, l: number) => { const T = tm(sec.uk, 4), a = T.slots[p], b = T.slots[p + l - 1]; return a && b ? `${fmt(a.s)}-${fmt(b.e)}` : ''; };
  for (let d = 0; d < 6; d++) {
    if (!uks.some((u) => dayOn(u, d))) continue; const cells: any[] = [];
    for (let p = 0; p < mx; p++) {
      let en: any = null, sec: any = null;
      for (const s of S.sections) { const c = S.tt[s.id][d][p]; const e = ents(c).find((q: any) => q.t === tid); if (e) { en = Object.assign({}, e, { pos: c.pos, len: c.len }); sec = s; break; } }
      if (!en) { const off = uks.every((u) => !dayOn(u, d) || p >= dayP(u, d)); cells.push(off ? { off: 1 } : (d === 4 && uks.some((u) => friDiff(u)) ? { ft: ftT(p) } : {})); continue; }
      cells.push(en.pos ? { skip: 1 } : { ft: d === 4 && friDiff(sec.uk) ? ftS(sec, p, en.len || 1) : '', h: hue(en.sub), a: esc(SUB(en.sub).name), b: esc(secShort(sec)) + (sec.wing === 'Combined' ? ' (' + SCN[sec.scope] + ')' : sec.wing !== t.gender ? ' (' + sec.wing + ')' : ''), len: en.len || 1 });
    }
    rows.push({ lab: FULL[d], cells });
  }
  const u0 = uks[0], A = tm(u0, 0);
  return sheet({ title: `Timetable for ${t.name} ${yr4()}`, status: 'Published', corner: 'Day', heads: hd, after: S.cfg[u0].after, brk: `${fmt(A.brk.s)}-${fmt(A.brk.e)}`, rows, foot: `${esc(t.emp || '')} · ${tstats(tid).w} periods per week · Printed ${printed()}` }, x);
}
export function twSheets(sc: string, wg: string, day: number, x: Ctx) {
  const m = twModel(sc, wg, day); if (!m.np) return '<div class="card text-muted">No working day matches this selection.</div>';
  const PER = 14, pages = Math.max(1, Math.ceil(m.rows.length / PER)), scn = TWSC.find((q) => q[0] === m.sc)?.[1], wn = m.wg === 'both' ? 'Male + Female' : m.wg;
  let out = '';
  for (let i = 0; i < pages; i++) {
    const ch = m.rows.slice(i * PER, (i + 1) * PER);
    out += sheet({ title: `Teacher-wise Timetable · ${scn}${m.sc === 'both' ? '' : ' Section'} ${yr4()} (${wn})`, status: 'Published', corner: 'Teacher', heads: m.heads.map((q: string[], p: number) => ({ n: p + 1, t: q.join('<br>') })), after: m.after,
      brk: m.uks.length ? `${fmt(tm(m.uks[0], m.d).brk.s)}-${fmt(tm(m.uks[0], m.d).brk.e)}` : '',
      rows: ch.map((r: any) => ({ lab: esc(r.t.name), sub: (r.t.dept || '') + (m.wg === 'both' ? ' · ' + r.t.gender : ''), cells: r.cells.map((it: any[]) => (it.length ? { h: it[0].h, len: 1, parts: it.map((q) => ({ h: q.h, a: esc(q.cls), b: esc(q.sub) })) } : { free: 1 })) })),
      tot: ch.map((r: any) => r.tot), foot: `Academic year ${esc((E.S as any).year)} · Page ${i + 1} of ${pages} · Printed ${printed()}` }, x);
  }
  return out;
}
