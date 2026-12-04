// Date rules and form validation (India time). Used by the browser and the server.
export function indiaNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && addDays(s, 0) === s;
export const timeLabel = (time) => { const [h, m] = time.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const showDate = (date) => date.split('-').reverse().join('-');

export function dayError(date, business, now) {
  if (!validDate(date)) return 'date';
  const today = indiaNow(now).date;
  if (date < today || date > addDays(today, business.daysAhead)) return 'date';
  if (business.closedWeekdays.includes(new Date(`${date}T00:00:00Z`).getUTCDay())) return 'closed';
  return null;
}
export function isPast(date, time, now) {
  const n = indiaNow(now);
  return date === n.date && time <= n.time;
}

export function validate(body, business, now) {
  const text = (k) => (typeof body?.[k] === 'string' ? body[k].replace(/\s+/g, ' ').trim() : '');
  const b = {
    name: text('name'), address: text('address'),
    mobile: text('mobile').replace(/[ -]/g, '').replace(/^(\+91|91(?=\d{10}$)|0(?=\d{10}$))/, ''),
    email: text('email'), dob: text('dob'), service: text('service'),
    date: text('date'), time: text('time'), lang: body?.lang === 'ta' ? 'ta' : 'en',
  };
  const fields = [];
  if (b.name.length < 2 || b.name.length > 60) fields.push('name');
  if (b.address.length < 5 || b.address.length > 250) fields.push('address');
  if (!/^[6-9]\d{9}$/.test(b.mobile)) fields.push('mobile');
  if (b.email.length > 120 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(b.email)) fields.push('email');
  if (b.dob && (!validDate(b.dob) || b.dob > indiaNow(now).date)) fields.push('dob');
  if (!business.services.some((s) => s.id === b.service)) fields.push('service');
  if (dayError(b.date, business, now)) fields.push('date');
  if (!business.slots.includes(b.time) || isPast(b.date, b.time, now)) fields.push('time');
  return { booking: b, fields };
}
