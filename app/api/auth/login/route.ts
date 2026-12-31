import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { pool } from '@/db';
import { signSession, COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return NextResponse.json({ ok: false, error: 'Enter your email and password.' }, { status: 400 });
  const r = await pool.query('select * from users where lower(email)=lower($1)', [String(email).trim()]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(String(password), u.password_hash))) return NextResponse.json({ ok: false, error: 'Email or password is not correct.' }, { status: 401 });
  const token = await signSession({ uid: u.id, email: u.email, name: u.name, role: u.role, teacherId: u.teacher_id, coordSections: u.coord_sections || [] });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 12 });
  return res;
}
