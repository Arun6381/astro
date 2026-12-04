// Server only. The secret key must never be used in browser code.
import { createClient } from '@supabase/supabase-js';

export function db() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY');
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
export function check({ data, error, count }) {
  if (error) throw new Error(error.message);
  return count ?? data;
}
