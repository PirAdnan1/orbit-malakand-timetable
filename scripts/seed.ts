import './env';
import bcrypt from 'bcryptjs';
import { db, pool, t } from '../db';
import * as E from '../lib/engine';

const baseCfg: any = {
  school: { start: '08:40', n: 8, durs: [40, 35, 35, 35, 40, 35, 35, 35], after: 4, brk: 20, fri: 6, fs: { start: '08:00', brk: 15, durs: [35, 35, 35, 35, 35, 35, 35, 35] }, days: [1, 1, 1, 1, 1, 1] },
  college: { start: '08:30', n: 8, durs: [40, 40, 40, 40, 40, 40, 40, 40], after: 4, brk: 20, fri: 6, fs: { start: '08:00', brk: 15, durs: [35, 35, 35, 35, 35, 35, 35, 35] }, days: [1, 1, 1, 1, 1, 1] },
};

baseCfg.primary = JSON.parse(JSON.stringify(baseCfg.school)); baseCfg.early = JSON.parse(JSON.stringify(baseCfg.school));
baseCfg.early.n = 6; baseCfg.early.after = 3; baseCfg.early.fri = 5;

async function main() {
  const pw = process.env.SEED_PASSWORD || 'Orbit@12345';
  await pool.query('truncate users, teachers, subjects, sections, labs, reqs, unit_config, entries, versions, notes, changes, settings restart identity');
  for (const uk of E.UKS) await db.insert(t.unitConfig).values({ uk, cfg: JSON.parse(JSON.stringify(baseCfg[E.scOf(uk)])), status: 'Draft', publishedAt: null } as any);
  await db.insert(t.settings).values([{ key: 'year', value: '2026–27' }, { key: 'classes', value: { school: [], college: [], primary: [], early: [] } }]);
  const hash = await bcrypt.hash(pw, 10);
  await db.insert(t.users).values([
    { email: 'admin@orbit.edu.pk', name: 'Super Admin', role: 'admin', passwordHash: hash },
    { email: 'coord@orbit.edu.pk', name: 'Section Coordinator', role: 'coord', coordSections: [], passwordHash: hash },
    { email: 'management@orbit.edu.pk', name: 'Management', role: 'mgmt', passwordHash: hash },
  ] as any);
  const c = await pool.query('select count(*) from entries');
  console.log('Seed complete. The database is empty (no sample data). Users password:', pw);
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
