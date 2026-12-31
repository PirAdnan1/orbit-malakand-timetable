import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

import type { Session } from './roles';
export type { Session } from './roles';
export { ROLE_NAMES, ROLE_PAGES } from './roles';
export const COOKIE = 'orbit_session';
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-secret-change-me-please-32chars-min');

export async function signSession(s: Session) {
  return new SignJWT({ ...s }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('12h').sign(key());
}
export async function readToken(token?: string | null): Promise<Session | null> {
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, key()); return payload as any; } catch { return null; }
}
export async function getSession(): Promise<Session | null> {
  return readToken(cookies().get(COOKIE)?.value);
}
