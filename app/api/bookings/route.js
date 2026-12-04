import crypto from 'node:crypto';
import business from '../../../config/business.json';
import { validate } from '../../../lib/booking.js';
import { sendAll } from '../../../lib/notify.js';
import { db, check } from '../../../lib/supabase.js';

export const maxDuration = 60;

export async function POST(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return Response.json({ error: 'bad_request' }, { status: 415 });
  const raw = await request.text();
  if (raw.length > 10000) return Response.json({ error: 'bad_request' }, { status: 413 });
  let body;
  try { body = JSON.parse(raw); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }

  const { booking, fields } = validate(body, business);
  if (fields.length) return Response.json({ error: 'invalid', fields }, { status: 400 });
  booking.ref = `AS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  let client, result;
  try {
    client = db();
    // Vercel sets this header itself. Only a hash of the address is stored.
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const ip_hash = crypto.createHmac('sha256', process.env.SUPABASE_SECRET_KEY).update(ip).digest('hex');
    result = check(await client.rpc('book_slot', { b: { ...booking, ip_hash }, max_per_hour: Number(process.env.BOOKINGS_PER_HOUR || 5) }));
  } catch (e) {
    console.error(e.message);
    return Response.json({ error: 'server' }, { status: 500 });
  }
  if (result === 'slot_taken') return Response.json({ error: 'slot_taken' }, { status: 409 });
  if (result === 'too_many') return Response.json({ error: 'too_many' }, { status: 429 });

  // The booking is saved now; a messaging failure never loses it.
  let notify = { whatsapp: 'failed', email: 'failed', sms: 'failed' };
  try {
    notify = await sendAll(booking, business);
    check(await client.from('bookings').update({ notify }).eq('ref', booking.ref));
  } catch (e) {
    console.error(e.message);
  }
  return Response.json({ ref: booking.ref, date: booking.date, time: booking.time, service: booking.service, name: booking.name, notify }, { status: 201 });
}
