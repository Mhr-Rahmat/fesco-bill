import 'server-only';
import { cookies } from 'next/headers';
import { db } from './db';
import { HttpError } from './security';

export const adminCookie = 'fesco_admin_session';
export async function authRequest(path: string, options: { method?: string; token?: string; body?: unknown } = {}) {
  const url = process.env.SUPABASE_URL; const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new HttpError(503, 'Admin authentication is not configured.');
  const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/${path}`, {
    method: options.method || 'GET', cache: 'no-store', signal: AbortSignal.timeout(10000),
    headers: { apikey: key, 'Content-Type': 'application/json', ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (!response.ok) throw new HttpError(401, 'Sign-in failed. Check your details or sign in again.');
  return response;
}
export async function requireAdmin() {
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token) throw new HttpError(401, 'Please sign in to continue.');
  const response = await authRequest('user', { token });
  const user = await response.json() as { id: string; email?: string };
  if (!user.id) throw new HttpError(401, 'Please sign in again.');
  const admins = await db<{ user_id: string }[]>(`admins?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`, { admin: true });
  if (!admins.length) throw new HttpError(403, 'This account does not have administrator access.');
  return { id: user.id, email: user.email, token };
}
