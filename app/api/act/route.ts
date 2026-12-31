import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { runAction } from '@/lib/actions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.type !== 'string') return NextResponse.json({ ok: false, error: 'Bad request.' }, { status: 400 });
  const type: string = body.type, p = body.payload && typeof body.payload === 'object' ? body.payload : {};
  const r = await runAction(type, p, me);
  return NextResponse.json(r.body, { status: r.status });
}
