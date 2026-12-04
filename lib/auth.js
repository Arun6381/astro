import crypto from 'node:crypto';
import { db, check } from './supabase.js';

const hash = (s) => crypto.createHash('sha256').update(s).digest();
const deny = (message, status, headers) => new Response(message, { status, headers });

// Returns null when the owner password is correct, otherwise the response to send.
export async function adminDenied(request) {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) return deny('Set ADMIN_PASSWORD to enable the admin page.', 503);
  const [scheme, value = ''] = (request.headers.get('authorization') || '').split(' ');
  const login = { 'WWW-Authenticate': 'Basic realm="Admin"' };
  if (scheme !== 'Basic') return deny('Login required', 401, login);

  const client = db();
  const since = new Date(Date.now() - 15 * 60e3).toISOString();
  const failures = check(await client.from('admin_failures').select('*', { count: 'exact', head: true }).gte('at', since));
  if (failures >= 20) return deny('Too many wrong passwords. Try again in 15 minutes.', 429);

  const decoded = Buffer.from(value, 'base64').toString();
  if (crypto.timingSafeEqual(hash(decoded.slice(decoded.indexOf(':') + 1)), hash(secret))) return null;
  check(await client.from('admin_failures').insert({}));
  return deny('Login required', 401, login);
}
