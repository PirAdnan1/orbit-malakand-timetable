import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { withState, publicState } from '@/lib/state';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 });
  const { S } = await withState(() => null, { save: false });
  return NextResponse.json({ ok: true, me, state: publicState(S) });
}
