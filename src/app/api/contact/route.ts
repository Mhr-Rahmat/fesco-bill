import { db, contactConfigured } from '@/lib/server/db';
import { readJson, requireOrigin, limitRequests, errorResponse, HttpError } from '@/lib/server/security';

export async function POST(request: Request) {
  try {
    requireOrigin(request);
    if (!contactConfigured()) throw new HttpError(503, 'The contact inbox is not connected yet. Please try again after setup.');
    const data = await readJson(request); const ur = data.locale === 'ur';
    if (typeof data.website === 'string' && data.website) throw new HttpError(400, ur ? 'فارم دوبارہ مکمل کریں۔' : 'Please complete the form again.');
    if (typeof data.started !== 'number' || Date.now() - data.started < 2000 || Date.now() - data.started > 86400000) throw new HttpError(400, ur ? 'چند لمحے رک کر دوبارہ بھیجیں۔ صفحہ پرانا ہو تو تازہ کریں۔' : 'Please wait a moment before sending, or refresh an old form.');
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const email = typeof data.email === 'string' ? data.email.trim() : '';
    const message = typeof data.message === 'string' ? data.message.trim() : '';
    if (name.length < 2 || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || message.length > 3000) throw new HttpError(400, ur ? 'نام، درست ای میل اور ۱۰ سے ۳۰۰۰ حروف کا پیغام درج کریں۔' : 'Enter your name, a valid email, and a message between 10 and 3,000 characters.');
    await limitRequests(request, 'contact', 5, 15);
    await db('contact_messages', { method: 'POST', admin: true, prefer: 'return=minimal', body: { name, email, message, locale: ur ? 'ur' : 'en' } });
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
