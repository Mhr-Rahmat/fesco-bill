import { NextResponse, type NextRequest } from 'next/server';
export function proxy(request: NextRequest) {
  const locale = request.nextUrl.pathname.split('/')[1] === 'ur' ? 'ur' : 'en';
  const headers = new Headers(request.headers); headers.set('x-site-locale', locale);
  return NextResponse.next({ request: { headers } });
}
export const config = { matcher: ['/((?!_next/static|_next/image|bill-instruction-poster.png).*)'] };
