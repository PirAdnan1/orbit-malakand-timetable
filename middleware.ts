import { NextResponse, type NextRequest } from 'next/server';
import { readToken, COOKIE } from '@/lib/auth';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/api/auth/login')) return NextResponse.next();
  const s = await readToken(req.cookies.get(COOKIE)?.value);
  if (!s) {
    if (pathname.startsWith('/api/')) return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 });
    if (pathname !== '/login') return NextResponse.redirect(new URL('/login', req.url));
  } else if (pathname === '/login') return NextResponse.redirect(new URL('/', req.url));
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|logo.jpg).*)'] };
