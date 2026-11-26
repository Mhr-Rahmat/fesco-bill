import { constantEqual, errorResponse, HttpError } from '@/lib/server/security';
import { syncFeeds } from '@/lib/server/sync';
export const maxDuration = 300;
export async function GET(request: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret || secret.length < 32) throw new HttpError(503, 'Scheduled updates are not configured.');
    if (!constantEqual(request.headers.get('authorization') || '', `Bearer ${secret}`)) throw new HttpError(401, 'Unauthorized.');
    return Response.json(await syncFeeds(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
