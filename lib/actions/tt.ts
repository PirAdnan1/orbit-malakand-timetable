/* eslint-disable */
import * as E from '@/lib/engine';
import * as H from '@/lib/helpers';
const { SEC, TCH, SUB, secLabel, DAYS, ents } = E as any;

export class ActionError extends Error {}
export const fail = (m: string): never => { throw new ActionError(m); };

/** Port of afterEdit: record the change, keep a "Manual edits" snapshot, notify. */
export function afterEdit(S: any, user: any, msg: string, secId: string, tids: string[]) {
  const sc = SEC(secId).uk;
  S.changes.unshift({ at: E.now(), by: user.name, msg });
  const last = S.versions.find((v: any) => v.uk === sc);
  const snapData = () => { const d: any = {}; E.secsOf(sc).forEach((s: any) => (d[s.id] = S.tt[s.id])); return JSON.stringify(d); };
  if (last && last.label === 'Manual edits') { last.data = snapData(); last.at = E.now(); } else E.snapshot(sc, 'Manual edits', user.name);
  if (S.status[sc] === 'Published') E.notify('change', 'Timetable modified after publication', `${msg} The published ${E.ukName(sc)} timetable no longer matches the last approved version.`, tids);
  else { if (S.status[sc] === 'Approved') S.status[sc] = 'Under Review'; E.notify('change', 'Timetable changed', msg, tids); }
}

function needCell(S: any, sec: string, d: number, p: number) {
  if (!S.tt[sec]) fail('Section not found.');
  const e = S.tt[sec]?.[d]?.[p];
  if (!e) fail('That period is empty.');
  return e;
}

export function setBlock(S: any, user: any, secId: string, d: number, p: number, idx: number, patch: any, label: string) {
  needCell(S, secId, d, p);
  const snap = E.cloneSec(secId), info = E.takeBlock(secId, d, p), old = ents(info.en).map((x: any) => x.t);
  const en = { ...info.en, alts: (info.en.alts || []).map((x: any) => ({ ...x })) };
  if (idx === 0) Object.assign(en, patch); else { if (!en.alts[idx - 1]) { E.restoreSec(secId, snap); fail('Group not found.'); } Object.assign(en.alts[idx - 1], patch); }
  if (patch.t && !TCH(patch.t)) { E.restoreSec(secId, snap); fail('Teacher not found.'); }
  if (info.en.lock) en.lock = true;
  const r: any = E.canPlace(secId, d, info.start, info.len, en);
  if (!r.ok) { E.restoreSec(secId, snap); fail(r.msg); }
  E.putEntry(secId, d, info.start, info.len, en);
  afterEdit(S, user, `${secLabel(SEC(secId))}: ${label}.`, secId, old.concat(ents(en).map((x: any) => x.t)));
}

export function applyMove(S: any, user: any, id: string, d1: number, p1: number, d2: number, p2: number, label?: string) {
  const A = needCell(S, id, d1, p1), B = S.tt[id][d2]?.[p2];
  const r: any = E.doMove(id, d1, p1, d2, p2);
  if (!r.ok) fail(r.msg);
  afterEdit(S, user, `${secLabel(SEC(id))}: ${label || SUB(A.sub).name + ' moved'}.`, id, ents(A).map((x: any) => x.t).concat(B ? ents(B).map((x: any) => x.t) : []));
  return { d: d2, p: r.p2 };
}

export const ttActions: Record<string, (S: any, p: any, user: any) => any> = {
  'tt.move': (S, p, u) => ({ sel: applyMove(S, u, p.sec, p.d1, p.p1, p.d2, p.p2, p.label) }),
  'tt.set': (S, p, u) => {
    const lab = p.patch.t !== undefined ? 'teacher changed to ' + (TCH(p.patch.t) ? TCH(p.patch.t).name : '') : 'laboratory changed to ' + (p.patch.room || 'none');
    setBlock(S, u, p.sec, p.d, p.p, +p.k || 0, p.patch, lab);
  },
  'tt.addpar': (S, p, u) => {
    const e = needCell(S, p.sec, p.d, p.p);
    if (e.lock) fail('This period is locked.');
    if (!SUB(p.sub) || !TCH(p.t)) fail('Choose a subject and a teacher.');
    if (ents(e).length >= 3) fail('At most three subjects can run in parallel.');
    const snap = E.cloneSec(p.sec), info = E.takeBlock(p.sec, p.d, p.p), sbj = SUB(p.sub);
    const en = { ...info.en, alts: (info.en.alts || []).concat([{ sub: p.sub, t: p.t, room: info.len > 1 && sbj.lab ? sbj.lab : '' }]) };
    const r: any = E.canPlace(p.sec, p.d, info.start, info.len, en);
    if (!r.ok) { E.restoreSec(p.sec, snap); fail(r.msg); }
    E.putEntry(p.sec, p.d, info.start, info.len, en);
    afterEdit(S, u, `${secLabel(SEC(p.sec))}: ${sbj.name} added in parallel.`, p.sec, ents(en).map((x: any) => x.t));
  },
  'tt.rmpar': (S, p, u) => {
    const e = needCell(S, p.sec, p.d, p.p);
    if (e.lock) fail('This period is locked.');
    const i = +p.k; if (!(i >= 1)) fail('Choose a parallel subject to remove.');
    const info = E.takeBlock(p.sec, p.d, p.p), en = { ...info.en, alts: info.en.alts.filter((_: any, j: number) => j !== i - 1) };
    E.putEntry(p.sec, p.d, info.start, info.len, en);
    afterEdit(S, u, `${secLabel(SEC(p.sec))}: parallel subject removed.`, p.sec, ents(info.en).map((x: any) => x.t));
  },
  'tt.lock': (S, p) => {
    const e = needCell(S, p.sec, p.d, p.p), st = p.p - (e.pos || 0), v = !e.lock;
    for (let i = 0; i < (e.len || 1); i++) S.tt[p.sec][p.d][st + i].lock = v;
    return { locked: v };
  },
  'tt.locksec': (S, p) => { if (!S.tt[p.sec]) fail('Section not found.'); S.tt[p.sec].forEach((r: any[]) => r.forEach((e) => { if (e) e.lock = !!p.lock; })); },
  'tt.clear': (S, p, u) => {
    const e = needCell(S, p.sec, p.d, p.p); if (e.lock) fail('This period is locked. Unlock it first.');
    const i = E.takeBlock(p.sec, p.d, p.p);
    afterEdit(S, u, `${secLabel(SEC(p.sec))}: ${SUB(i.en.sub).name} removed from ${DAYS[p.d]} period ${p.p + 1}.`, p.sec, ents(i.en).map((x: any) => x.t));
  },
  /* place every missing period of the chosen sections, clash-free, keeping what is already placed */
  'tt.autofill': (S, p, u) => {
    const ids: string[] = (p.secs || []).filter((x: string) => SEC(x)); if (!ids.length) fail('Choose at least one section.');
    let placed = 0, left = 0; const why: string[] = [];
    const rs = S.reqs.filter((r: any) => ids.includes(r.sec) && E.clusterOf(r)[0] === r).sort((a: any, b: any) => (SUB(b.sub).pri - SUB(a.sub).pri) || (b.per - a.per));
    for (const r of rs) {
      if (E.placedOf(r.sec, r.sub) >= r.per) continue;
      placed += E.placeMissing(r.sec, r) || 0;
      const l = r.per - E.placedOf(r.sec, r.sub);
      if (l > 0) { left += l; if (why.length < 4) why.push(`${secLabel(SEC(r.sec))} ${SUB(r.sub).name}: ${E.why(r.sec, r)}`); }
    }
    if (placed) { const uks = [...new Set(ids.map((i) => SEC(i).uk))] as string[]; uks.forEach((uk) => { if (S.status[uk] === 'Draft') S.status[uk] = 'Generated'; }); S.changes.unshift({ at: E.now(), by: u.name, msg: `Auto-placed ${placed} period${placed > 1 ? 's' : ''} for ${ids.length} section${ids.length > 1 ? 's' : ''}.` }); }
    return { placed, left, why, msg: left ? `Placed ${placed}. ${left} could not be placed without a clash.` : `Placed ${placed} period${placed === 1 ? '' : 's'}. No clashes.` };
  },
  'tt.fill': (S, p, u) => {
    const r = S.reqs.find((x: any) => x.id === p.req); if (!r) fail('Requirement not found.');
    const n = E.placeMissing(r.sec, r), left = r.per - E.placedOf(r.sec, r.sub);
    if (n) S.changes.unshift({ at: E.now(), by: u.name, msg: `${secLabel(SEC(r.sec))}: placed ${n} ${SUB(r.sub).name} period${n > 1 ? 's' : ''}.` });
    return { placed: n, left, why: left ? E.why(r.sec, r) : '' };
  },
  'tt.restore': (S, p, u) => {
    for (const id in p.snaps) { if (!S.tt[id]) continue; S.tt[id] = JSON.parse(p.snaps[id]); }
    const ids = Object.keys(p.snaps).filter((i) => S.tt[i]);
    if (ids.length) S.changes.unshift({ at: E.now(), by: u.name, msg: 'Last change undone.' });
  },
  'tt.suggest': (S, p) => {
    const e = needCell(S, p.sec, p.d, p.p), id = p.sec, info = E.takeBlock(id, p.d, p.p);
    const alts = H.altSlots(id, p.d, p.p, info.len, info.en, 3).map((a: any) => ({ kind: 'move', d: a.d, p: a.p, label: `Move to ${DAYS[a.d]} period ${a.p + 1} (free for class, teacher and lab)` }));
    E.putEntry(id, p.d, info.start, info.len, info.en);
    const sw: any[] = [];
    if (info.len === 1) for (let d = 0; d < 6; d++) {
      if (!E.dayOn(SEC(id).uk, d)) continue;
      for (let q = 0; q < E.dayP(SEC(id).uk, d); q++) {
        const B = S.tt[id][d][q]; if (!B || B.lock || B.len > 1 || (d === p.d && q === p.p)) continue;
        const snap = E.cloneSec(id), r = E.doMove(id, p.d, p.p, d, q); E.restoreSec(id, snap);
        if (r.ok) sw.push({ kind: 'swap', d, p: q, label: `Swap with ${SUB(B.sub).name} (${ents(B).map((x: any) => TCH(x.t).name).join(' + ')}) on ${DAYS[d]} period ${q + 1}` });
      }
    }
    return { suggestions: alts.concat(sw.slice(0, 3)).map((x: any, i: number) => ({ ...x, i })) };
  },
  'clash.alts': (S, p) => {
    const V = E.validateAll(), h = V.hard.find((x: any) => x.id === p.id); if (!h) fail('That conflict no longer exists.');
    const u = h.b || h.a, secId = u.sec, en = S.tt[secId]?.[u.d]?.[u.p]; if (!en) return { alts: [], teachers: [], u };
    const info = E.takeBlock(secId, u.d, u.p);
    const alts = H.altSlots(secId, u.d, u.p, info.len, info.en).map((a: any) => ({ ...a, time: E.fmt(E.tm(SEC(secId).uk, a.d).slots[a.p].s) }));
    const ft = H.freeTeachers(secId, u.d, u.p, u.sub).filter((t: any) => t.id !== u.t).map((t: any) => ({ id: t.id, name: t.name, w: E.tstats(t.id).w, max: t.maxWeek }));
    E.putEntry(secId, u.d, info.start, info.len, info.en);
    return { alts, teachers: ft, u };
  },
  'clash.auto': (S, p, u) => {
    let fixed = 0;
    for (let k = 0; k < 25; k++) {
      const v = E.validateAll(), h = v.hard.find((x: any) => x.kind === 'teacher' || x.kind === 'room' || x.kind === 'avail'); if (!h) break;
      let done = false;
      for (const un of [h.b, h.a].filter(Boolean)) {
        const e = S.tt[un.sec][un.d][un.p]; if (!e || e.lock) continue;
        const snap = E.cloneSec(un.sec), info = E.takeBlock(un.sec, un.d, un.p), al = H.altSlots(un.sec, un.d, un.p, info.len, info.en, 1);
        if (al.length) { E.putEntry(un.sec, al[0].d, al[0].p, info.len, info.en, ); done = true; fixed++; break; }
        E.restoreSec(un.sec, snap);
      }
      if (!done) break;
    }
    if (fixed) { S.changes.unshift({ at: E.now(), by: u.name, msg: `Auto-resolved ${fixed} conflict${fixed > 1 ? 's' : ''}.` }); E.UKS.forEach((k: string) => E.snapshot(k, 'Auto-resolved conflicts', u.name)); }
    return { fixed };
  },
};
