import { pgTable, text, integer, boolean, jsonb, primaryKey, timestamp, serial } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull(), // admin | coord | teacher | mgmt
  teacherId: text('teacher_id'), // for role = teacher
  coordSections: jsonb('coord_sections').$type<string[]>().notNull().default([]), // for role = coord
  passwordHash: text('password_hash').notNull(),
});

export const teachers = pgTable('teachers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  emp: text('emp').notNull().default(''),
  dept: text('dept').notNull().default(''),
  scope: text('scope').notNull().default('Both'), // School | College | Primary | Early | Both
  gender: text('gender').notNull().default('Male'),
  maxDay: integer('max_day').notNull().default(6),
  maxWeek: integer('max_week').notNull().default(30),
  unav: jsonb('unav').$type<string[]>().notNull().default([]),
  pref: jsonb('pref').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('Active'),
  subs: jsonb('subs').$type<string[]>().notNull().default([]),
});

export const subjects = pgTable('subjects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').notNull().default('Theory'),
  diff: integer('diff').notNull().default(2),
  pri: integer('pri').notNull().default(2),
  max: integer('max').notNull().default(2),
  lab: text('lab').notNull().default(''),
  hue: integer('hue').notNull().default(200),
});

export const sections = pgTable('sections', {
  id: text('id').primaryKey(),
  scope: text('scope').notNull(), // school | college | primary | early
  wing: text('wing').notNull(), // Male | Female | Combined (primary, early)
  cls: text('cls').notNull(),
  groupName: text('group_name').notNull().default(''),
  name: text('name').notNull(),
});

export const labs = pgTable('labs', {
  name: text('name').primaryKey(),
  kind: text('kind').notNull().default('Laboratory'),
  cap: integer('cap').notNull().default(30),
  avail: boolean('avail').notNull().default(true),
});

export const reqs = pgTable('reqs', {
  id: integer('id').primaryKey(),
  sec: text('sec').notNull(),
  sub: text('sub').notNull(),
  teacher: text('teacher').notNull(),
  per: integer('per').notNull(),
  dbl: integer('dbl').notNull().default(0),
  grp: text('grp').notNull().default(''),
  rot: text('rot').notNull().default(''),
});

export const unitConfig = pgTable('unit_config', {
  uk: text('uk').primaryKey(), // school-Male, school-Female, college-Male, college-Female
  cfg: jsonb('cfg').$type<any>().notNull(),
  status: text('status').notNull().default('Draft'),
  publishedAt: text('published_at'),
});

export const entries = pgTable('entries', {
  sec: text('sec').notNull(),
  day: integer('day').notNull(),
  period: integer('period').notNull(),
  g: integer('g').notNull().default(0), // 0 = main subject, 1.. = parallel group
  sub: text('sub').notNull(),
  teacher: text('teacher').notNull(),
  room: text('room').notNull().default(''),
  locked: boolean('locked').notNull().default(false),
  len: integer('len').notNull().default(1),
  pos: integer('pos').notNull().default(0),
  blk: text('blk'),
}, (t) => ({ pk: primaryKey({ columns: [t.sec, t.day, t.period, t.g] }) }));

export const versions = pgTable('versions', {
  id: integer('id').primaryKey(),
  uk: text('uk').notNull(),
  label: text('label').notNull(),
  by: text('by').notNull(),
  at: text('at').notNull(),
  status: text('status').notNull(),
  data: text('data').notNull(),
});

export const notes = pgTable('notes', {
  id: integer('id').primaryKey(),
  kind: text('kind').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  at: text('at').notNull(),
  teachers: jsonb('teachers').$type<any>().notNull(),
});

export const changes = pgTable('changes', {
  id: serial('id').primaryKey(),
  at: text('at').notNull(),
  by: text('by').notNull(),
  msg: text('msg').notNull(),
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<any>().notNull(),
});
export const _ts = timestamp; // keep import used
