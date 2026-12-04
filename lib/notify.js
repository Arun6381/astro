// Sends the confirmation by email, SMS (MSG91) and WhatsApp (Meta Cloud API).
// A channel without credentials in the environment variables reports "not_configured" and sends nothing.
import nodemailer from 'nodemailer';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function details(booking, business) {
  const lang = booking.lang;
  const service = business.services.find((s) => s.id === booking.service)[lang];
  const date = booking.date.split('-').reverse().join('-');
  const [h, m] = booking.time.split(':').map(Number);
  const time = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  return { name: booking.name, service, date, time, ref: booking.ref };
}

async function post(url, headers, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  const text = await res.text();
  // MSG91 can answer HTTP 200 with {"type":"error"}.
  if (!res.ok || /"type"\s*:\s*"error"/.test(text)) throw new Error(`${res.status} ${text.slice(0, 300)}`);
}

async function email(booking, business, d, env) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) return 'not_configured';
  const port = Number(env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST, port, secure: port === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  const ta = booking.lang === 'ta';
  const title = ta ? 'உங்கள் முன்பதிவு உறுதி செய்யப்பட்டது' : 'Your appointment is confirmed';
  const rows = [
    [ta ? 'பெயர்' : 'Name', d.name], [ta ? 'சேவை' : 'Service', d.service],
    [ta ? 'தேதி' : 'Date', d.date], [ta ? 'நேரம்' : 'Time', d.time],
    [ta ? 'பதிவு எண்' : 'Booking ref', d.ref],
  ];
  const from = env.MAIL_FROM || env.SMTP_USER;
  await transport.sendMail({
    from, to: booking.email, subject: `${title} (${d.ref})`,
    text: `${title}\n\n${rows.map((r) => r.join(': ')).join('\n')}\n\n${business.name[booking.lang]}\n${business.phone}`,
    html: `<h2>${title}</h2><table>${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join('')}</table><p>${esc(business.name[booking.lang])}<br>${esc(business.phone)}</p>`,
  });
  if (env.OWNER_EMAIL) {
    // A failed owner copy must not mark the customer's email as failed.
    await transport.sendMail({
      from, to: env.OWNER_EMAIL, subject: `New booking ${d.ref}: ${d.date} ${d.time}`,
      text: ['name', 'mobile', 'email', 'address', 'dob', 'service', 'date', 'time'].map((k) => `${k}: ${booking[k] || '-'}`).join('\n'),
    }).catch((e) => console.error('Owner email failed:', e.message));
  }
  return 'sent';
}

async function sms(booking, business, d, env) {
  const template = booking.lang === 'ta' ? env.MSG91_TEMPLATE_ID_TA : env.MSG91_TEMPLATE_ID_EN;
  if (!env.MSG91_AUTH_KEY || !template) return 'not_configured';
  await post('https://control.msg91.com/api/v5/flow/', { authkey: env.MSG91_AUTH_KEY }, {
    template_id: template,
    recipients: [{ mobiles: `91${booking.mobile}`, var1: d.name.slice(0, 30), var2: d.service.slice(0, 30), var3: d.date, var4: d.time, var5: d.ref }],
  });
  return 'sent';
}

async function whatsapp(booking, business, d, env) {
  const template = booking.lang === 'ta' ? env.WHATSAPP_TEMPLATE_TA : env.WHATSAPP_TEMPLATE_EN;
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID || !template) return 'not_configured';
  const version = env.WHATSAPP_API_VERSION || 'v26.0';
  await post(`https://graph.facebook.com/${version}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    { Authorization: `Bearer ${env.WHATSAPP_TOKEN}` }, {
      messaging_product: 'whatsapp', to: `91${booking.mobile}`, type: 'template',
      template: {
        name: template, language: { code: booking.lang === 'ta' ? 'ta' : 'en' },
        components: [{ type: 'body', parameters: [d.name, d.service, d.date, d.time, d.ref].map((text) => ({ type: 'text', text })) }],
      },
    });
  return 'sent';
}

export async function sendAll(booking, business, env = process.env) {
  const d = details(booking, business);
  const channels = { whatsapp, email, sms };
  const entries = await Promise.all(Object.entries(channels).map(async ([key, fn]) => {
    try {
      return [key, await fn(booking, business, d, env)];
    } catch (e) {
      console.error(`${key} failed for ${booking.ref}:`, e.message);
      return [key, 'failed'];
    }
  }));
  return Object.fromEntries(entries);
}
