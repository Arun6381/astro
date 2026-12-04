import business from '../../../config/business.json';
import { dayError, isPast } from '../../../lib/booking.js';
import { db, check } from '../../../lib/supabase.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const date = new URL(request.url).searchParams.get('date') || '';
  const error = dayError(date, business);
  if (error) return Response.json({ error }, { status: 400 });
  try {
    const rows = check(await db().from('bookings').select('time').eq('date', date).eq('status', 'confirmed'));
    const taken = new Set(rows.map((r) => r.time));
    return Response.json({ slots: business.slots.map((time) => ({ time, state: taken.has(time) ? 'booked' : isPast(date, time) ? 'past' : 'free' })) });
  } catch (e) {
    console.error(e.message);
    return Response.json({ error: 'server', detail: process.env.NODE_ENV === 'development' ? e.message : undefined }, { status: 500 });
  }
}
