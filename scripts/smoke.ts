import './env';
import { runAction } from '../lib/actions';
import * as E from '../lib/engine';
import { pool } from '../db';
import { overallSheet, teacherSheet } from '../lib/sheets';
const me: any = { uid: 1, email: 'a', name: 'Admin', role: 'admin', teacherId: null, coordSections: [] };
let S: any;
const run = async (t: string, p: any) => { const r = await runAction(t, p, me); if (!r.body.ok) console.log('FAIL', t, r.body.error); else S = r.body.state; return r; };
(async () => {
  for (const n of ['Islamiyat', 'Pak Studies', 'English', 'Math']) await run('subject.save', { name: n, max: 2 });
  const sub = (n: string) => S.subjects.find((s: any) => s.name === n).id;
  for (const [n, e] of [['Hamid Sb', 'H1'], ['Noor Sb', 'N1'], ['Eng Sb', 'E1'], ['Math Sb', 'M1']]) await run('teacher.save', { name: n, gender: 'Male', emp: e, scope: 'Both', maxDay: 6, maxWeek: 36 });
  const tc = (n: string) => S.teachers.find((t: any) => t.name === n).id;
  await run('section.add', { scope: 'school', wing: 'Male', cls: '9th', names: ['A', 'B'] });
  await run('section.add', { scope: 'primary', cls: 'Class 1', names: ['A'] });
  const sec = S.sections.filter((s: any) => s.cls === '9th');
  console.log('sections', S.sections.map((s: any) => s.id + ':' + s.uk));
  for (const s of sec) {
    await run('req.save', { sec: s.id, sub: sub('Islamiyat'), t: tc('Hamid Sb'), per: 3, dbl: 0, grp: '', rot: 'A' });
    await run('req.save', { sec: s.id, sub: sub('Pak Studies'), t: tc('Noor Sb'), per: 3, dbl: 0, grp: '', rot: 'A' });
    await run('req.save', { sec: s.id, sub: sub('English'), t: tc('Eng Sb'), per: 5, dbl: 0, grp: '' });
  }
  const pr = S.sections.find((s: any) => s.scope === 'primary');
  await run('req.save', { sec: pr.id, sub: sub('Math'), t: tc('Math Sb'), per: 4, dbl: 0, grp: '' });
  let r = await run('gen.run', { scope: 'school', wing: 'Male', mode: 'full', ids: sec.map((s: any) => s.id) }); console.log('gen school', JSON.stringify(r.body.result));
  r = await run('gen.run', { scope: 'primary', wing: 'Combined', mode: 'full', ids: [pr.id] }); console.log('gen primary', JSON.stringify(r.body.result));
  const { withState } = await import('../lib/state');
  await withState(async () => {
    const v: any = E.validateAll(); console.log('hard', v.hard.length);
    const ent = (s: any) => { const o: string[] = []; for (let d = 0; d < 6; d++) for (let p = 0; p < 8; p++) { const c = (E.S as any).tt[s.id][d][p]; if (c) o.push(d + ':' + p + ':' + c.sub); } return o.join(' '); };
    sec.forEach((s: any) => console.log(s.id, ent(s)));
    const ctx: any = { logo: '', fit: false };
    const h = overallSheet('school-Male', 0, ctx as any); console.log('combined cell', /scomb/.test(h), (h.match(/\(Mon-Wed\)|\(Thu-Sat\)/g) || []).length, /Timetable for Primary/.test(overallSheet('primary-Combined', 0, ctx as any)));
    console.log('teacher sheet', teacherSheet(tc('Hamid Sb'), ctx as any).length > 500);
  });
  await pool.end();
})();
