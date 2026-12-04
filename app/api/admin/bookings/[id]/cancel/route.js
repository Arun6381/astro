import { adminDenied } from '../../../../../../lib/auth.js';
import { db, check } from '../../../../../../lib/supabase.js';

export async function POST(request, { params }) {
  const denied = await adminDenied(request);
  if (denied) return denied;
  // Requiring JSON blocks cross-site form posts.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 });
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) return Response.json({ ok: false }, { status: 404 });
  const rows = check(await db().from('bookings').update({ status: 'cancelled' }).eq('id', id).select('id'));
  return Response.json({ ok: rows.length > 0 }, { status: rows.length ? 200 : 404 });
}
