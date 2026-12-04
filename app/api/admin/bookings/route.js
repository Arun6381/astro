import { adminDenied } from '../../../../lib/auth.js';
import { indiaNow } from '../../../../lib/booking.js';
import { db, check } from '../../../../lib/supabase.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const denied = await adminDenied(request);
  if (denied) return denied;
  const rows = check(await db().from('bookings')
    .select('id,date,time,name,mobile,email,address,dob,service,ref,notify,status')
    .gte('date', indiaNow().date).order('date').order('time'));
  return Response.json(rows, { headers: { 'Cache-Control': 'no-store' } });
}
