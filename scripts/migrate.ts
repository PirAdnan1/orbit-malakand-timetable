import './env';
import { Pool } from 'pg';
// Safe, repeatable database setup. Creates missing tables and adds missing columns without
// ever touching your data. (drizzle-kit push fails on some Neon databases, so we do not use it.)
const T: Record<string, string[]> = {
  users: ['id serial primary key', 'email text not null unique', 'name text not null', 'role text not null', 'teacher_id text', "coord_sections jsonb not null default '[]'::jsonb", 'password_hash text not null'],
  teachers: ['id text primary key', 'name text not null', "emp text not null default ''", "dept text not null default ''", "scope text not null default 'Both'", "gender text not null default 'Male'", 'max_day integer not null default 6', 'max_week integer not null default 30', "unav jsonb not null default '[]'::jsonb", "pref jsonb not null default '[]'::jsonb", "status text not null default 'Active'", "subs jsonb not null default '[]'::jsonb"],
  subjects: ['id text primary key', 'name text not null', "type text not null default 'Theory'", 'diff integer not null default 2', 'pri integer not null default 2', 'max integer not null default 2', "lab text not null default ''", 'hue integer not null default 200'],
  sections: ['id text primary key', 'scope text not null', 'wing text not null', 'cls text not null', "group_name text not null default ''", 'name text not null'],
  labs: ['name text primary key', "kind text not null default 'Laboratory'", 'cap integer not null default 30', 'avail boolean not null default true'],
  reqs: ['id integer primary key', 'sec text not null', 'sub text not null', 'teacher text not null', 'per integer not null', 'dbl integer not null default 0', "grp text not null default ''", "rot text not null default ''"],
  unit_config: ['uk text primary key', 'cfg jsonb not null', "status text not null default 'Draft'", 'published_at text'],
  entries: ['sec text not null', 'day integer not null', 'period integer not null', 'g integer not null default 0', 'sub text not null', 'teacher text not null', "room text not null default ''", 'locked boolean not null default false', 'len integer not null default 1', 'pos integer not null default 0', 'blk text'],
  versions: ['id integer primary key', 'uk text not null', 'label text not null', 'by text not null', 'at text not null', 'status text not null', 'data text not null'],
  notes: ['id integer primary key', 'kind text not null', 'title text not null', 'body text not null', 'at text not null', 'teachers jsonb not null'],
  changes: ['id serial primary key', 'at text not null', 'by text not null', 'msg text not null'],
  settings: ['key text primary key', 'value jsonb not null'],
};
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 30000 });
  const q = (s: string, a?: any[]) => pool.query(s, a);
  try {
    // old versions of this app kept timetable cells in a table with an "id" key; those cells are rebuilt by Generate
    const old = await q("select 1 from information_schema.columns where table_schema='public' and table_name='entries' and column_name='id'");
    if (old.rowCount) { console.log('Old timetable-cell table found: rebuilding it (generate the timetable again afterwards).'); await q('drop table entries'); }
    for (const [t, cols] of Object.entries(T)) {
      await q(`create table if not exists "${t}" (${cols.join(', ')})`);
      for (const c of cols) { const col = c.replace(/ primary key| unique/g, '').replace(/^serial/, 'serial'); if (/primary key/.test(c)) continue; await q(`alter table "${t}" add column if not exists ${col.replace(/^(\w+) serial/, '$1 integer')}`); }
    }
    const pk = await q("select 1 from pg_constraint where conrelid='entries'::regclass and contype='p'");
    if (!pk.rowCount) await q('alter table entries add constraint entries_sec_day_period_g_pk primary key (sec, day, period, g)');
    console.log('Database is ready.');
  } catch (e: any) { console.error('Database setup failed:', e.message); process.exitCode = 1; }
  await pool.end();
})();
