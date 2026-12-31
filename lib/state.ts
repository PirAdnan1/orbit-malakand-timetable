import { db, pool } from '@/db';
import * as sch from '@/db/schema';
import { desc, inArray, sql } from 'drizzle-orm';
import * as E from '@/lib/engine';

/** Build the in-memory working state from Postgres. */
export async function loadState(opts: { versions?: boolean } = {}) {
  const [teachers, subjects, sections, labs, reqs, cfgs, entries, notes, changes, settings] = await Promise.all([
    db.select().from(sch.teachers).orderBy(sch.teachers.name),
    db.select().from(sch.subjects).orderBy(sch.subjects.name),
    db.select().from(sch.sections),
    db.select().from(sch.labs).orderBy(sch.labs.name),
    db.select().from(sch.reqs).orderBy(sch.reqs.id),
    db.select().from(sch.unitConfig),
    db.select().from(sch.entries),
    db.select().from(sch.notes).orderBy(desc(sch.notes.id)).limit(80),
    db.select().from(sch.changes).orderBy(desc(sch.changes.id)).limit(100),
    db.select().from(sch.settings),
  ]);
  const vers = await db.select().from(sch.versions).orderBy(desc(sch.versions.id)).limit(60);
  const maxV = await pool.query('select coalesce(max(id),0) m from versions');
  const maxN = await pool.query('select coalesce(max(id),0) m from notes');
  const set: any = {};
  settings.forEach((s) => (set[s.key] = s.value));
  const S: any = {
    year: set.year || '2026–27',
    classes: { school: [], college: [], primary: [], early: [], ...(set.classes || {}) },
    clashLog: set.clashLog || [],
    subjects: subjects.map((s) => ({ ...s })),
    teachers: teachers.map((t) => ({ ...t })),
    rooms: labs.map((l) => ({ ...l })),
    sections: sections
      .map((s) => ({ id: s.id, scope: s.scope, wing: s.wing, uk: s.scope + '-' + s.wing, cls: s.cls, group: s.groupName, name: s.name }))
      .sort(secSort),
    reqs: reqs.map((r) => ({ id: 'r' + r.id, sec: r.sec, sub: r.sub, t: r.teacher, per: r.per, dbl: r.dbl, grp: r.grp, rot: r.rot || '' })),
    cfg: {}, status: {}, pubAt: {}, tt: {},
    versions: vers.map((v) => ({ ...v, data: opts.versions === false ? '' : v.data })),
    notes: notes.map((n) => ({ ...n })),
    changes: changes.map((c) => ({ at: c.at, by: c.by, msg: c.msg })),
  };
  cfgs.forEach((c) => { S.cfg[c.uk] = c.cfg; S.status[c.uk] = c.status; S.pubAt[c.uk] = c.publishedAt; });
  for (const uk of E.UKS) if (!S.cfg[uk]) { S.cfg[uk] = E.defaultCfg(E.scOf(uk)); S.status[uk] = 'Draft'; S.pubAt[uk] = null; }
  E.setState(S);
  for (const s of S.sections) E.initTT(s.id);
  return { S, entries, maxV: maxV.rows[0].m, maxN: maxN.rows[0].m };
}

export function secSort(a: any, b: any) {
  const o = (x: any) => ({ school: 0, college: 4, primary: 8, early: 9 } as any)[x.scope] + (x.wing === 'Female' ? 2 : 0);
  return o(a) - o(b) || String(a.cls).localeCompare(String(b.cls), undefined, { numeric: true }) || String(a.group).localeCompare(b.group) || String(a.name).localeCompare(b.name);
}

function fillTT(S: any, entries: any[]) {
  let maxBlk = 0;
  const groups: Record<string, any[]> = {};
  for (const e of entries) { if (S.tt[e.sec]) (groups[e.sec + '|' + e.day + '|' + e.period] ||= []).push(e); if (e.blk) maxBlk = Math.max(maxBlk, +String(e.blk).slice(1) || 0); }
  for (const k in groups) {
    const arr = groups[k].sort((a, b) => a.g - b.g), m = arr[0];
    S.tt[m.sec][m.day][m.period] = {
      sub: m.sub, t: m.teacher, room: m.room, lock: m.locked, len: m.len, pos: m.pos, blk: m.blk,
      alts: arr.slice(1).map((x) => ({ sub: x.sub, t: x.teacher, room: x.room })),
    };
  }
  E.C.BLK = Math.max(E.C.BLK, maxBlk);
}

/** Load, run fn on the engine state, then persist everything that changed. */
let chain: Promise<any> = Promise.resolve();
/** Saving actions run one at a time (in this server and across servers), so two requests can never overwrite each other's timetable rows. */
export async function withState<T>(fn: (S: any) => T | Promise<T>, opts: { save?: boolean } = {}): Promise<{ result: T; S: any }> {
  if (opts.save === false) return withStateRaw(fn, opts);
  // one at a time inside this server; across servers persist() takes a transaction-level lock
  // (session-level locks are unsafe behind Neon's pooler: they can stay held and freeze every later save)
  const run = chain.then(() => withStateRaw(fn, opts));
  chain = run.catch(() => null);
  return run;
}
async function withStateRaw<T>(fn: (S: any) => T | Promise<T>, opts: { save?: boolean } = {}): Promise<{ result: T; S: any }> {
  const { S, entries, maxV, maxN } = await loadState();
  E.setState(S);
  E.C.VID = Number(maxV); E.C.NID = Number(maxN);
  fillTT(S, entries);
  const before = {
    tt: Object.fromEntries(S.sections.map((s: any) => [s.id, JSON.stringify(S.tt[s.id])])),
    cfg: JSON.stringify([S.cfg, S.status, S.pubAt]),
    ver: new Map(S.versions.map((v: any) => [v.id, v.at + v.data + v.status])),
    nNotes: S.notes.length, nCh: S.changes.length, maxV: Number(maxV), maxN: Number(maxN),
    clash: JSON.stringify(S.clashLog),
  };
  const result = await fn(S);
  E.setState(S);
  if (opts.save !== false) await persist(S, before);
  return { result, S };
}

async function persist(S: any, before: any) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query('select pg_advisory_xact_lock(727001)');
    // timetable cells
    const changed = S.sections.filter((s: any) => JSON.stringify(S.tt[s.id]) !== before.tt[s.id]).map((s: any) => s.id);
    if (changed.length) {
      await client.query('delete from entries where sec = any($1)', [changed]);
      const rows: any[] = [];
      for (const id of changed) S.tt[id].forEach((row: any[], d: number) => row.forEach((c: any, p: number) => {
        if (!c) return;
        E.ents(c).forEach((x: any, g: number) => rows.push([id, d, p, g, x.sub, x.t, x.room || '', !!c.lock, c.len || 1, c.pos || 0, c.blk || null]));
      }));
      for (let i = 0; i < rows.length; i += 400) {
        const part = rows.slice(i, i + 400), vals: any[] = [];
        const ph = part.map((r, k) => { vals.push(...r); return '(' + r.map((_: any, j: number) => '$' + (k * 11 + j + 1)).join(',') + ')'; }).join(',');
        await client.query(`insert into entries (sec,day,period,g,sub,teacher,room,locked,len,pos,blk) values ${ph}`, vals);
      }
    }
    // bells, status, published
    if (JSON.stringify([S.cfg, S.status, S.pubAt]) !== before.cfg) {
      for (const uk of Object.keys(S.cfg))
        await client.query('insert into unit_config (uk,cfg,status,published_at) values ($1,$2,$3,$4) on conflict (uk) do update set cfg=$2,status=$3,published_at=$4', [uk, JSON.stringify(S.cfg[uk]), S.status[uk], S.pubAt[uk] || null]);
    }
    // versions: new + edited
    for (const v of S.versions) {
      if (v.id > before.maxV) await client.query('insert into versions (id,uk,label,by,at,status,data) values ($1,$2,$3,$4,$5,$6,$7)', [v.id, v.uk, v.label, v.by, v.at, v.status, v.data]);
      else if (before.ver.get(v.id) !== v.at + v.data + v.status) await client.query('update versions set at=$2,data=$3,status=$4 where id=$1', [v.id, v.at, v.data, v.status]);
    }
    for (const n of S.notes) if (n.id > before.maxN) await client.query('insert into notes (id,kind,title,body,at,teachers) values ($1,$2,$3,$4,$5,$6)', [n.id, n.kind, n.title, n.body, n.at, JSON.stringify(n.teachers)]);
    const addCh = S.changes.length - before.nCh;
    for (let i = addCh - 1; i >= 0; i--) await client.query('insert into changes (at,by,msg) values ($1,$2,$3)', [S.changes[i].at, S.changes[i].by, S.changes[i].msg]);
    if (JSON.stringify(S.clashLog) !== before.clash) await client.query(`insert into settings (key,value) values ('clashLog',$1) on conflict (key) do update set value=$1`, [JSON.stringify(S.clashLog.slice(0, 100))]);
    await client.query('commit');
  } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }
}

/** State safe to send to the browser: version snapshots are large, so only their metadata goes out. */
export function publicState(S: any) {
  return { ...S, versions: S.versions.map((v: any) => ({ id: v.id, uk: v.uk, label: v.label, by: v.by, at: v.at, status: v.status })) };
}
