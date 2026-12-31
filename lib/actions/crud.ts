/* eslint-disable */
import { pool } from '@/db';
import * as E from '@/lib/engine';
import * as H from '@/lib/helpers';
import { fail } from './tt';
const { SEC, TCH, SUB, secLabel, ents } = E as any;
const uid = (p: string) => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const q = (sql: string, args: any[] = []) => pool.query(sql, args);
const j = (x: any) => JSON.stringify(x);

export const crudActions: Record<string, (S: any, p: any, user: any) => Promise<any> | any> = {
  /* ---------------- teachers ---------------- */
  'teacher.save': async (S, p) => {
    const v = p;
    if (!String(v.name || '').trim()) fail('Enter the teacher’s name.');
    if (!['Male', 'Female'].includes(v.gender)) fail('Choose Male or Female.');
    if (!['School', 'College', 'Primary', 'Early', 'Both'].includes(v.scope)) fail('Choose School, College, Primary, Early or All sections.');
    const maxDay = +v.maxDay, maxWeek = +v.maxWeek;
    if (!(maxDay > 0 && maxWeek >= maxDay)) fail('Weekly maximum must be at least the daily maximum.');
    if (v.emp && S.teachers.some((x: any) => x.emp === v.emp && x.id !== v.id)) fail('That employee ID is already used.');
    const subs = (v.subs || []).filter((s: string) => SUB(s));
    const o = [String(v.name).trim(), v.gender, v.emp || '', v.dept || '', v.scope, maxDay, maxWeek, j(H.parseSlots(Array.isArray(v.unav) ? v.unav.join(',') : v.unav)), j(H.parseSlots(Array.isArray(v.pref) ? v.pref.join(',') : v.pref)), v.status || 'Active', j(subs)];
    if (v.id) {
      if (!TCH(v.id)) fail('Teacher not found.');
      await q('update teachers set name=$2,gender=$3,emp=$4,dept=$5,scope=$6,max_day=$7,max_week=$8,unav=$9,pref=$10,status=$11,subs=$12 where id=$1', [v.id, ...o]);
    } else await q('insert into teachers (id,name,gender,emp,dept,scope,max_day,max_week,unav,pref,status,subs) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)', [uid('t'), ...o]);
    return { msg: 'Teacher saved.' };
  },
  'teacher.delete': async (S, p) => {
    if (!TCH(p.id)) fail('Teacher not found.');
    const hasReq = S.reqs.some((r: any) => r.t === p.id);
    const hasTT = S.sections.some((s: any) => S.tt[s.id].some((r: any[]) => r.some((c) => ents(c).some((x: any) => x.t === p.id))));
    if (hasReq || hasTT) {
      if (!p.reassignTo) fail('This teacher still has classes. Choose another teacher to take them over.');
      if (p.reassignTo === p.id || !TCH(p.reassignTo)) fail('Choose a different, existing teacher to take over the classes.');
      await q('update reqs set teacher=$2 where teacher=$1', [p.id, p.reassignTo]);
      await q('update entries set teacher=$2 where teacher=$1', [p.id, p.reassignTo]);
    }
    await q('delete from teachers where id=$1', [p.id]);
    await q(`update users set teacher_id=null where teacher_id=$1`, [p.id]);
    return { msg: p.reassignTo ? 'Teacher deleted. Their classes moved to ' + TCH(p.reassignTo).name + '. Check Clash Detection.' : 'Teacher deleted.' };
  },
  'teacher.import': async (S, p) => {
    const rows = H.impParse(String(p.text || ''), p.gender || 'Male', S.teachers, S.subjects).filter((r: any) => !r.err);
    for (const r of rows) await q('insert into teachers (id,name,gender,emp,dept,scope,max_day,max_week,unav,pref,status,subs) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
      [uid('t'), r.name, r.gender, r.emp || '', r.dept || '', r.scope, r.maxDay, r.maxWeek, '[]', '[]', 'Active', j(r.subIds)]);
    return { msg: `${rows.length} teacher${rows.length === 1 ? '' : 's'} imported.`, count: rows.length };
  },
  /* ---------------- subjects ---------------- */
  'subject.save': async (S, p) => {
    if (!String(p.name || '').trim()) fail('Enter a subject name.');
    if (!(+p.max >= 1)) fail('Daily maximum must be at least 1.');
    if (p.lab && !S.rooms.some((r: any) => r.name === p.lab)) fail('Choose an existing laboratory.');
    if (S.subjects.some((s: any) => s.name.toLowerCase() === String(p.name).trim().toLowerCase() && s.id !== p.id)) fail('A subject with this name already exists.');
    const a = [String(p.name).trim(), p.type || 'Theory', +p.diff || 2, +p.pri || 2, +p.max, p.lab || ''];
    if (p.id) { if (!SUB(p.id)) fail('Subject not found.'); await q('update subjects set name=$2,type=$3,diff=$4,pri=$5,max=$6,lab=$7 where id=$1', [p.id, ...a]); }
    else await q('insert into subjects (id,name,type,diff,pri,max,lab,hue) values ($1,$2,$3,$4,$5,$6,$7,$8)', [uid('s'), ...a, Math.floor(Math.random() * 360)]);
    return { msg: 'Subject saved.' };
  },
  'subject.delete': async (S, p) => {
    if (!SUB(p.id)) fail('Subject not found.');
    if (S.reqs.some((r: any) => r.sub === p.id)) fail('This subject is used in weekly requirements. Remove those first.');
    await q('delete from subjects where id=$1', [p.id]);
    await q(`update teachers set subs = (select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements_text(subs) x where x <> $1)`, [p.id]);
    return { msg: 'Subject deleted.' };
  },
  /* ---------------- weekly requirements ---------------- */
  'req.save': async (S, p) => {
    if (!SEC(p.sec)) fail('Choose a class section.'); if (!SUB(p.sub)) fail('Choose a subject.'); if (!TCH(p.t)) fail('Choose a teacher.');
    const per = +p.per, dbl = +p.dbl || 0;
    if (!(per >= 1)) fail('Periods per week must be at least 1.');
    if (dbl < 0 || dbl * 2 > per) fail('Double periods cannot use more periods than the weekly total.');
    const id = p.id ? +String(p.id).slice(1) : 0;
    if (p.grp && p.rot) fail('A subject cannot be both parallel (same day) and alternating (different days). Choose one.');
    if (p.rot) {
      if (!['A', 'B', 'C'].includes(p.rot)) fail('Rotation must be 1, 2 or 3.');
      if (dbl) fail('Alternating subjects use single periods. Set double periods to 0.');
      const mates = S.reqs.filter((x: any) => x.sec === p.sec && x.rot === p.rot && x.id !== p.id), days = [0, 1, 2, 3, 4, 5].filter((d) => E.dayOn(SEC(p.sec).uk, d)).length, tot = mates.reduce((a: number, m: any) => a + m.per, 0) + per;
      if (mates.length >= 2) fail('At most three subjects can alternate in one slot.');
      if (tot > days) fail(`Alternating subjects share one slot, so their periods add up to ${tot} but only ${days} working days exist.`);
    }
    if (S.reqs.some((x: any) => x.sec === p.sec && x.sub === p.sub && x.id !== p.id)) fail('This section already has that subject. Edit the existing row.');
    if (p.grp) {
      if (!['A', 'B', 'C'].includes(p.grp)) fail('Parallel group must be A, B or C.');
      const mates = S.reqs.filter((x: any) => x.sec === p.sec && x.grp === p.grp && x.id !== p.id);
      if (mates.some((m: any) => m.per !== per || m.dbl !== dbl)) fail('Subjects taught at the same time need the same periods per week and double periods.');
      if (mates.some((m: any) => m.t === p.t)) fail('The same teacher cannot teach both groups at once.');
      if (mates.length >= 2) fail('At most three subjects can run in parallel.');
    }
    if (id) await q('update reqs set sec=$2,sub=$3,teacher=$4,per=$5,dbl=$6,grp=$7,rot=$8 where id=$1', [id, p.sec, p.sub, p.t, per, dbl, p.grp || '', p.rot || '']);
    else { const m = await q('select coalesce(max(id),0)+1 n from reqs'); await q('insert into reqs (id,sec,sub,teacher,per,dbl,grp,rot) values ($1,$2,$3,$4,$5,$6,$7,$8)', [m.rows[0].n, p.sec, p.sub, p.t, per, dbl, p.grp || '', p.rot || '']); }
    return { msg: 'Requirement saved. Generate or place missing periods to apply it.' };
  },
  /* copy every requirement of one section to other sections (same teachers) */
  'req.copy': async (S, p) => {
    if (!SEC(p.from)) fail('Choose the section to copy from.');
    const to: string[] = (p.to || []).filter((x: string) => x !== p.from && SEC(x)); if (!to.length) fail('Choose at least one section to copy to.');
    const src = S.reqs.filter((r: any) => r.sec === p.from); if (!src.length) fail('The source section has no requirements.');
    let add = 0, skip = 0; const m = await q('select coalesce(max(id),0) n from reqs'); let n = +m.rows[0].n;
    for (const t of to) for (const r of src) {
      if (S.reqs.some((x: any) => x.sec === t && x.sub === r.sub)) { skip++; continue; }
      await q('insert into reqs (id,sec,sub,teacher,per,dbl,grp,rot) values ($1,$2,$3,$4,$5,$6,$7,$8)', [++n, t, r.sub, r.t, r.per, r.dbl, r.grp || '', r.rot || '']); add++;
    }
    return { msg: `${add} requirement${add === 1 ? '' : 's'} copied to ${to.length} section${to.length === 1 ? '' : 's'}.${skip ? ' ' + skip + ' skipped (subject already there).' : ''} Change teachers where a section has its own teacher.` };
  },
  /* paste many lines: Subject, Teacher, Periods[, Double] -> applied to every chosen section */
  'req.bulk': async (S, p) => {
    const secs: string[] = (p.secs || []).filter((x: string) => SEC(x)); if (!secs.length) fail('Choose at least one section.');
    const norm = (x: string) => x.toLowerCase().replace(/\s+/g, ' ').trim();
    const lines = String(p.text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean); if (!lines.length) fail('Paste at least one line.');
    const rows: any[] = [], errs: string[] = [];
    lines.forEach((l, i) => {
      const c = l.split(/[,\t|;]/).map((x) => x.trim()); if (i === 0 && /^subject/i.test(c[0])) return;
      const sub = S.subjects.find((s: any) => norm(s.name) === norm(c[0] || ''));
      const tn = norm(c[1] || ''), tl = S.teachers.filter((t: any) => norm(t.name) === tn), tc = tl.length ? tl : S.teachers.filter((t: any) => tn && norm(t.name).includes(tn));
      const per = +c[2], dbl = +c[3] || 0;
      if (!sub) errs.push(`Line ${i + 1}: subject "${c[0]}" not found.`);
      else if (tc.length !== 1) errs.push(`Line ${i + 1}: ${tc.length ? 'more than one teacher matches' : 'teacher not found'} "${c[1]}".`);
      else if (!(per >= 1)) errs.push(`Line ${i + 1}: periods must be a number.`);
      else if (dbl < 0 || dbl * 2 > per) errs.push(`Line ${i + 1}: double periods are too many.`);
      else rows.push({ sub: sub.id, t: tc[0].id, per, dbl });
    });
    if (errs.length) fail(errs.slice(0, 6).join(' ') + (errs.length > 6 ? ` (+${errs.length - 6} more)` : '') + ' Nothing was added.');
    let add = 0, skip = 0; const m = await q('select coalesce(max(id),0) n from reqs'); let n = +m.rows[0].n;
    for (const s of secs) for (const r of rows) {
      if (S.reqs.some((x: any) => x.sec === s && x.sub === r.sub)) { skip++; continue; }
      await q('insert into reqs (id,sec,sub,teacher,per,dbl,grp,rot) values ($1,$2,$3,$4,$5,$6,$7,$8)', [++n, s, r.sub, r.t, r.per, r.dbl, '', '']); add++;
    }
    return { msg: `${add} requirement${add === 1 ? '' : 's'} added to ${secs.length} section${secs.length === 1 ? '' : 's'}.${skip ? ' ' + skip + ' skipped (subject already there).' : ''}` };
  },
  'req.delete': async (S, p) => {
    const r = S.reqs.find((x: any) => x.id === p.id); if (!r) fail('Requirement not found.');
    // clear this subject's periods from the class timetable
    S.tt[r.sec].forEach((row: any[], d: number) => row.forEach((c: any, i: number) => {
      if (!c) return;
      const keep = ents(c).filter((x: any) => x.sub !== r.sub);
      if (keep.length === ents(c).length) return;
      if (!keep.length) row[i] = null; else row[i] = { ...c, ...keep[0], alts: keep.slice(1) };
    }));
    await q('delete from reqs where id=$1', [+String(r.id).slice(1)]);
    return { msg: 'Requirement deleted. Its placed periods were cleared.' };
  },
  /* ---------------- classes & sections ---------------- */
  'section.add': async (S, p) => {
    if (!E.SCOPES.includes(p.scope)) fail('Choose School, College, Primary or Early.');
    const comb = p.scope === 'primary' || p.scope === 'early'; if (comb) p.wing = 'Combined'; else if (!['Male', 'Female'].includes(p.wing)) fail('Choose a wing.');
    const cls = String(p.cls || '').trim(); if (!cls) fail('Enter a class.');
    const grp = p.scope === 'college' ? String(p.group || '').trim() : ''; if (p.scope === 'college' && !grp) fail('College sections need a group.');
    const names = Array.from(new Set((p.names || []).map((x: string) => String(x).trim()).filter(Boolean))) as string[];
    if (!names.length) fail('Choose or enter at least one section.');
    for (const n of names) if (S.sections.some((x: any) => x.scope === p.scope && x.wing === p.wing && x.cls === cls && x.name === n && x.group === grp)) fail(`${n} already exists for that class${comb ? '.' : ' in the ' + p.wing + ' wing.'}`);
    for (const n of names) await q('insert into sections (id,scope,wing,cls,group_name,name) values ($1,$2,$3,$4,$5,$6)', [uid('X'), p.scope, p.wing, cls, grp, n]);
    if (!S.classes[p.scope].includes(cls)) { S.classes[p.scope].push(cls); await q(`insert into settings (key,value) values ('classes',$1) on conflict (key) do update set value=$1`, [j(S.classes)]); }
    return { msg: `${names.length} section${names.length > 1 ? 's' : ''} added. Add subject requirements next.` };
  },
  'section.save': async (S, p) => {
    const s = SEC(p.id); if (!s) fail('Section not found.');
    if (p.scope === 'primary' || p.scope === 'early') p.wing = 'Combined';
    const cls = String(p.cls || '').trim(), name = String(p.name || '').trim(); if (!cls || !name) fail('Enter the class and section.');
    const grp = p.scope === 'college' ? String(p.group || '').trim() : ''; if (p.scope === 'college' && !grp) fail('College sections need a group.');
    if (S.sections.some((x: any) => x.id !== p.id && x.scope === p.scope && x.wing === p.wing && x.cls === cls && x.name === name && x.group === grp)) fail(`${name} already exists for that class${p.wing === 'Combined' ? '.' : ' in the ' + p.wing + ' wing.'}`);
    if (p.scope !== s.scope || p.wing !== s.wing) {
      if (S.tt[p.id].some((r: any[]) => r.some(Boolean))) fail('This section already has a timetable. Delete it and add a new section to move it to another wing or to College.');
    }
    await q('update sections set scope=$2,wing=$3,cls=$4,group_name=$5,name=$6 where id=$1', [p.id, p.scope, p.wing, cls, grp, name]);
    return { msg: 'Section saved.' };
  },
  'section.delete': async (S, p) => {
    if (!SEC(p.id)) fail('Section not found.');
    await q('delete from entries where sec=$1', [p.id]); await q('delete from reqs where sec=$1', [p.id]); await q('delete from sections where id=$1', [p.id]);
    S.sections = S.sections.filter((s: any) => s.id !== p.id); delete S.tt[p.id];
    return { msg: 'Section deleted with its requirements and timetable.' };
  },
  /* ---------------- laboratories ---------------- */
  'lab.save': async (S, p) => {
    const name = String(p.name || '').trim(); if (!name) fail('Enter a laboratory name.'); if (!(+p.cap > 0)) fail('Enter the capacity.');
    if (p.old) {
      if (name !== p.old && S.rooms.some((x: any) => x.name === name)) fail('That laboratory name exists.');
      await q('update labs set name=$2,cap=$3 where name=$1', [p.old, name, +p.cap]);
      if (name !== p.old) { await q('update entries set room=$2 where room=$1', [p.old, name]); await q('update subjects set lab=$2 where lab=$1', [p.old, name]); }
    } else { if (S.rooms.some((x: any) => x.name === name)) fail('That laboratory name exists.'); await q(`insert into labs (name,kind,cap,avail) values ($1,'Laboratory',$2,true)`, [name, +p.cap]); }
    return { msg: 'Laboratory saved.' };
  },
  'lab.delete': async (S, p) => {
    if (S.subjects.some((s: any) => s.lab === p.name)) fail('A subject still uses this laboratory. Change that subject first.');
    const used = await q('select 1 from entries where room=$1 limit 1', [p.name]); if (used.rowCount) fail('This laboratory is used in a timetable. Clear those periods first.');
    await q('delete from labs where name=$1', [p.name]); return { msg: 'Laboratory deleted.' };
  },
  'lab.toggle': async (S, p) => {
    const r = S.rooms.find((x: any) => x.name === p.name); if (!r) fail('Laboratory not found.');
    await q('update labs set avail=$2 where name=$1', [p.name, !r.avail]);
    return { msg: r.name + (!r.avail ? ' is available.' : ' is closed. Existing periods there now show as conflicts when validated.') };
  },
  /* ---------------- bells ---------------- */
  'cfg.save': (S, p) => {
    const uk = p.uk; if (!S.cfg[uk]) fail('Unknown timetable.');
    const c = p.cfg, old = S.cfg[uk];
    if (!/^\d{2}:\d{2}$/.test(c.start) || !/^\d{2}:\d{2}$/.test(c.fs.start)) fail('Enter valid start times.');
    if (!(c.n >= 4 && c.n <= E.MAXP)) fail(`Number of periods must be between 4 and ${E.MAXP}.`);
    if (!(c.after >= 1 && c.after < c.n)) fail('The break must come after one of the periods.');
    if (!(c.fri >= 1 && c.fri <= c.n)) fail('Friday periods must be between 1 and the number of periods.');
    if (!(c.brk >= 5 && c.brk <= 90) || !(c.fs.brk >= 5 && c.fs.brk <= 90)) fail('Break length must be 5 to 90 minutes.');
    for (let i = 0; i < c.n; i++) if (!(c.durs[i] >= 20 && c.durs[i] <= 120) || !(c.fs.durs[i] >= 15 && c.fs.durs[i] <= 120)) fail('Period lengths must be between 15 and 120 minutes.');
    if (!Array.isArray(c.days) || c.days.length !== 6 || !c.days.some(Boolean)) fail('Choose at least one working day.');
    const asmOf = (a: any) => { const on = !!(a && a.on), min = a && a.min !== undefined ? Number(a.min) : 20; if (on && !(min >= 5 && min <= 60)) fail('Assembly length must be 5 to 60 minutes.'); return { on, min: on ? min : (min >= 5 && min <= 60 ? min : 20) }; };
    const asm = asmOf(c.asm), fasm = asmOf(c.fs.asm);
    S.cfg[uk] = { asm, start: c.start, n: c.n, durs: c.durs.slice(0, 8).map(Number), after: c.after, brk: c.brk, fri: c.fri, fs: { asm: fasm, start: c.fs.start, brk: c.fs.brk, durs: c.fs.durs.slice(0, 8).map(Number) }, days: c.days.map((x: any) => (x ? 1 : 0)) };
    E.resetTimes();
    const er = H.cfgOK(uk);
    if (er) { S.cfg[uk] = old; E.resetTimes(); fail(er); }
    return { msg: 'Bells saved.' };
  },
  'year.set': async (S, p) => {
    const y = String(p.year || '').trim(); if (!/^\d{4}[–-]\d{2}$/.test(y)) fail('Use a year like 2026–27.');
    await q(`insert into settings (key,value) values ('year',$1) on conflict (key) do update set value=$1`, [j(y)]); return { msg: 'Academic year set.' };
  },
};
