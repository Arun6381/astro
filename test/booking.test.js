import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { validate, dayError } from '../lib/booking.js';
import { sendAll } from '../lib/notify.js';

const business = JSON.parse(fs.readFileSync(new URL('../config/business.json', import.meta.url)));
const now = new Date('2026-12-04T08:00:00Z'); // 1:30 PM in India
const good = { name: 'Kumar', address: '12 North Street, Madurai', mobile: '+91 98765 43210', email: 'k@example.com', service: 'numerology', date: '2026-12-10', time: '11:00', lang: 'ta' };

test('accepts a good booking and cleans the mobile number', () => {
  const r = validate(good, business, now);
  assert.deepStrictEqual(r.fields, []);
  assert.strictEqual(r.booking.mobile, '9876543210');
});

test('rejects bad input and past times (India time)', () => {
  for (const bad of [{ mobile: '12345' }, { email: 'x' }, { name: '' }, { date: '2026-12-03' }, { date: '2026-02-30' }, { date: '2026-12-04', time: '12:00' }, { time: '02:00' }, { service: 'zzz' }]) {
    assert.notDeepStrictEqual(validate({ ...good, ...bad }, business, now).fields, [], JSON.stringify(bad));
  }
  assert.strictEqual(dayError('2027-12-01', business, now), 'date');
});

test('builds SMS and WhatsApp requests; reports provider errors', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    calls.push({ url, body: JSON.parse(opts.body) });
    return new Response(url.includes('msg91') ? '{"type":"error"}' : '{}');
  });
  t.mock.method(console, 'error', () => {});
  const result = await sendAll({ ...good, mobile: '9876543210', ref: 'AS-1' }, business,
    { MSG91_AUTH_KEY: 'k', MSG91_TEMPLATE_ID_TA: 't', WHATSAPP_TOKEN: 'w', WHATSAPP_PHONE_NUMBER_ID: '1', WHATSAPP_TEMPLATE_TA: 'x' });
  assert.deepStrictEqual(result, { whatsapp: 'sent', email: 'not_configured', sms: 'failed' });
  assert.strictEqual(calls.find((c) => c.url.includes('facebook')).body.to, '919876543210');
});
