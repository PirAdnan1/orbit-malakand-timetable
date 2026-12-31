import './env';
import { pool } from '../db';

// Removes all sample timetable data (teachers, sections, requirements, timetables, versions, notes)
// but keeps users, bells and the academic year. Run: npm run db:empty
async function main() {
  await pool.query('truncate teachers, subjects, labs, sections, reqs, entries, versions, notes, changes restart identity');
  await pool.query("delete from settings where key='classes'");
  await pool.query("update unit_config set status='Draft', published_at=null");
  await pool.query("update users set teacher_id=null, coord_sections='[]'::jsonb");
  console.log('Sample data removed. Users and bells were kept. Add your own teachers and sections in the app.');
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
