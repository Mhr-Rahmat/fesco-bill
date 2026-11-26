import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { db } from './db';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export function requireOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const expected = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : new URL(request.url).origin;
  if (!origin || origin !== expected) throw new HttpError(403, 'Please submit this form from the website.');
}
export async function readJson(request: Request, maxBytes = 16000): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new HttpError(415, 'Use a JSON request.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'The request is empty.');
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new HttpError(413, 'The message is too large.'); }
    chunks.push(value);
  }
  try {
    const result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error();
    return result;
  } catch { throw new HttpError(400, 'The request could not be read.'); }
}
export async function limitRequests(request: Request, area: string, maximum: number, minutes: number) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(503, 'The service is not configured yet.');
  // Vercel overwrites x-vercel-forwarded-for. Other hosts must set a trusted
  // reverse proxy, otherwise all callers deliberately share the same bucket.
  const address = process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'shared' : 'shared';
  const key = createHmac('sha256', secret).update(`${area}:${address}`).digest('hex');
  const allowed = await db<boolean>('rpc/consume_rate_limit', { method: 'POST', admin: true, body: { p_key: key, p_limit: maximum, p_window_seconds: minutes * 60 } });
  if (!allowed) throw new HttpError(429, 'Too many attempts. Please wait and try again.');
}
export function constantEqual(a: string, b: string) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x,y); }
export function errorResponse(error: unknown) {
  return Response.json({ error: error instanceof HttpError ? error.message : 'The service is temporarily unavailable. Please try again later.' }, { status: error instanceof HttpError ? error.status : 503, headers: { 'Cache-Control': 'no-store' } });
}
