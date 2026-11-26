import { cookies } from 'next/headers';
import { adminCookie, authRequest, requireAdmin } from '@/lib/server/auth';
import { db, contactConfigured } from '@/lib/server/db';
import { errorResponse, HttpError, limitRequests, readJson, requireOrigin } from '@/lib/server/security';

export async function POST(request: Request) {
  try {
    requireOrigin(request);
    if (!contactConfigured()) throw new HttpError(503, 'Connect Supabase and configure RATE_LIMIT_SECRET before signing in.');
    const input = await readJson(request);
    if (typeof input.email !== 'string' || typeof input.password !== 'string' || input.email.length > 254 || input.password.length > 256) throw new HttpError(400, 'Enter your email and password.');
    await limitRequests(request, 'admin-login', 8, 15);
    const response = await authRequest('token?grant_type=password', { method: 'POST', body: { email: input.email, password: input.password } });
    const session = await response.json() as { access_token: string; expires_in: number; user: { id: string } };
    const admins = await db<{ user_id: string }[]>(`admins?user_id=eq.${encodeURIComponent(session.user.id)}&select=user_id`, { admin: true });
    if (!admins.length) { try { await authRequest('logout', { method: 'POST', token: session.access_token }); } catch {} throw new HttpError(403, 'This account is not a website administrator.'); }
    (await cookies()).set(adminCookie, session.access_token, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: Math.min(session.expires_in, 3600) });
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: Request) {
  try {
    requireOrigin(request); const store = await cookies(); const token = store.get(adminCookie)?.value;
    if (token) { try { await authRequest('logout', { method: 'POST', token }); } catch {} }
    store.delete(adminCookie);
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
export async function GET() {
  try { const admin = await requireAdmin(); return Response.json({ email: admin.email }, { headers: { 'Cache-Control': 'no-store' } }); }
  catch (error) { return errorResponse(error); }
}
