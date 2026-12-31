/* eslint-disable */
import * as E from '@/lib/engine';
const { SEC, TCH, SUB, secLabel, DAYS, fmt, ents, secsOf, placedOf } = E as any;

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const hue = (sub: string) => (SUB(sub) ? SUB(sub).hue : 0);
export const KIND: any = { teacher: 'Teacher clash', room: 'Lab clash', avail: 'Teacher unavailable', max: 'Daily limit', week: 'Weekly limit', req: 'Unassigned periods' };
export const SOFTKIND: any = { gap: 'Idle gap', run: 'Long run', pref: 'Preference', uneven: 'Uneven week', adj: 'Back-to-back', wing: 'Wing mix' };

export function hardMsg(h: any) {
  const L = (u: any) => secLabel(SEC(u.sec));
  if (h.kind === 'teacher') return `${TCH(h.t).name} is booked for ${L(h.a)} and ${L(h.b)} on ${DAYS[h.d]} at ${fmt(h.x.s)}.`;
  if (h.kind === 'room') return `${h.room} is used by ${L(h.a)} and ${L(h.b)} on ${DAYS[h.d]} at ${fmt(h.x.s)}.`;
  if (h.kind === 'avail') return `${TCH(h.t).name} is scheduled while unavailable (${DAYS[h.d]} ${fmt(h.x.s)}).`;
  if (h.kind === 'max') return `${TCH(h.t).name} has ${h.n} periods on ${DAYS[h.d]} (limit ${TCH(h.t).maxDay}).`;
  if (h.kind === 'week') return `${TCH(h.t).name} has ${h.n} periods this week (limit ${TCH(h.t).maxWeek}).`;
  return `${secLabel(SEC(h.r.sec))} is missing ${h.miss} ${SUB(h.r.sub).name} period${h.miss > 1 ? 's' : ''}.`;
}
export const completion = (uk: string) => {
  const S = E.S, ss = secsOf(uk).map((s: any) => s.id);
  let n = 0, d = 0;
  S.reqs.filter((r: any) => ss.includes(r.sec)).forEach((r: any) => { n += Math.min(placedOf(r.sec, r.sub), r.per); d += r.per; });
  return pct(n, d);
};
export const hardIn = (V: any, uk: string) => V.hard.filter((h: any) => (h.secs.length ? h.secs.some((x: string) => SEC(x) && SEC(x).uk === uk) : true)).length;
export const parseSlots = (s: string) =>
  String(s || '').split(',').map((x) => x.trim()).filter((x) => /^(mon|tue|wed|thu|fri|sat)(:[1-8])?$/i.test(x)).map((x) => { const a = x.split(':'); return a[0][0].toUpperCase() + a[0].slice(1).toLowerCase() + (a[1] ? ':' + a[1] : ''); });
export const fmtAt = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? String(iso) : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };

/* ---------- teacher import parser ---------- */
const GMAP: any = { m: 'Male', male: 'Male', man: 'Male', f: 'Female', female: 'Female', woman: 'Female' };
const HDR: any = { name: 'name', teacher: 'name', 'teacher name': 'name', gender: 'gender', sex: 'gender', 'employee id': 'emp', emp: 'emp', 'emp id': 'emp', id: 'emp', department: 'dept', dept: 'dept', section: 'scope', 'academic section': 'scope', scope: 'scope', subjects: 'subs', subject: 'subs', 'max/day': 'maxDay', 'max per day': 'maxDay', 'max periods per day': 'maxDay', 'max/week': 'maxWeek', 'max per week': 'maxWeek', 'max periods per week': 'maxWeek' };
const POS = ['name', 'gender', 'emp', 'dept', 'scope', 'subs', 'maxDay', 'maxWeek'];
function csvLine(l: string, d: string) {
  const o: string[] = []; let c = '', q = false;
  for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === d) { o.push(c.trim()); c = ''; } else c += ch; }
  o.push(c.trim()); return o;
}
export function impParse(text: string, defG: string, teachers: any[], subjects: any[]) {
  const lines = text.split(/\r?\n/).filter((x) => x.trim() && !x.trim().startsWith('#'));
  if (!lines.length) return [];
  const d = lines[0].includes('\t') ? '\t' : ',';
  let cols: string[] = POS, start = 0;
  const h = csvLine(lines[0], d).map((x) => HDR[x.toLowerCase()]);
  if (h.includes('name')) { cols = h; start = 1; }
  const ids = new Set(teachers.map((t) => t.emp).filter(Boolean)), nm = new Set(teachers.map((t) => (t.name + '|' + t.gender).toLowerCase()));
  return lines.slice(start).map((l, i) => {
    const c = csvLine(l, d), r: any = { line: start + i + 1, warn: [] as string[] };
    cols.forEach((k, j) => { if (k && c[j] !== undefined && c[j] !== '') r[k] = c[j]; });
    const err = (m: string) => { if (!r.err) r.err = m; };
    if (!r.name) err('Name is missing.');
    if (r.gender) { r.gender = GMAP[String(r.gender).toLowerCase()]; if (!r.gender) err('Gender must be Male or Female.'); } else r.gender = defG;
    const sc = String(r.scope || 'School').toLowerCase(); r.scope = ({ school: 'School', college: 'College', primary: 'Primary', early: 'Early', both: 'Both', all: 'Both' } as any)[sc]; if (!r.scope) err('Section must be School, College, Primary, Early or Both.');
    r.maxDay = r.maxDay ? +r.maxDay : 6; r.maxWeek = r.maxWeek ? +r.maxWeek : 30; if (!(r.maxDay > 0 && r.maxWeek >= r.maxDay)) err('Check max periods per day and per week.');
    r.subIds = [] as string[];
    String(r.subs || '').split(/[;|]/).map((x) => x.trim()).filter(Boolean).forEach((x) => { const s = subjects.find((y) => y.name.toLowerCase() === x.toLowerCase()); if (s) r.subIds.push(s.id); else r.warn.push('Unknown subject "' + x + '" ignored.'); });
    if (r.emp && ids.has(r.emp)) err('Employee ID already used.');
    if (r.name && r.gender && nm.has((r.name + '|' + r.gender).toLowerCase())) err('This teacher already exists.');
    if (!r.err) { if (r.emp) ids.add(r.emp); nm.add((r.name + '|' + r.gender).toLowerCase()); }
    return r;
  });
}

/* ---------- Smart Swap / alternatives (call on a state you may mutate temporarily) ---------- */
export function altSlots(secId: string, d: number, p: number, len: number, en: any, cap = 5) {
  const sec = SEC(secId), out: any[] = [];
  for (let d2 = 0; d2 < 6; d2++) {
    if (!E.dayOn(sec.uk, d2)) continue;
    for (let p2 = 0; p2 + len <= E.dayP(sec.uk, d2); p2++) {
      if (d2 === d && p2 === p) continue;
      if (E.canPlace(secId, d2, p2, len, en).ok) out.push({ d: d2, p: p2, c: E.costOf({ sec: secId, r: { sub: en.sub, t: en.t }, len }, d2, p2) });
    }
  }
  return out.sort((a, b) => a.c - b.c).slice(0, cap);
}
export function freeTeachers(secId: string, d: number, p: number, sub: string) {
  const S = E.S, sec = SEC(secId), T = E.tm(sec.uk, d).slots[p];
  return S.teachers.filter((t: any) => t.status === 'Active' && (sec.wing === 'Combined' || t.gender === sec.wing) && t.subs.includes(sub) && (t.scope === 'Both' || t.scope.toLowerCase() === sec.scope) && !E.unav(t, d, p) && !E.busy(t.id, d, T.s, T.e));
}
export function cfgOK(uk: string) {
  const S = E.S, c = S.cfg[uk];
  for (const s of secsOf(uk)) for (let d = 0; d < 6; d++) for (let p = 0; p < E.MAXP; p++) {
    const e = S.tt[s.id][d][p]; if (!e) continue;
    if (!E.dayOn(uk, d) || p >= E.dayP(uk, d)) return 'Periods exist outside the new schedule. Move them first.';
    if (e.len > 1 && e.pos === 0 && p < c.after && p + e.len > c.after) return 'A double period would run through the new break.';
  }
  return null;
}
