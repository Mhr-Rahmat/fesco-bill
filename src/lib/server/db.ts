import 'server-only';

export function databaseConfigured() { return !!(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY); }
export function contactConfigured() { return databaseConfigured() && (process.env.RATE_LIMIT_SECRET?.length || 0) >= 32; }
export class DatabaseError extends Error { constructor() { super('The database service is unavailable.'); } }

export async function db<T>(path: string, options: { method?: string; body?: unknown; admin?: boolean; prefer?: string; token?: string } = {}): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = options.admin ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new DatabaseError();
  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${path}`, {
    method: options.method || 'GET',
    headers: { apikey: key, Authorization: `Bearer ${options.token || key}`, 'Content-Type': 'application/json', ...(options.prefer ? { Prefer: options.prefer } : {}) },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new DatabaseError();
  if (response.status === 204 || response.headers.get('content-length') === '0') return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
