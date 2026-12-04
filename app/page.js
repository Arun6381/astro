'use client';
import { useEffect, useRef, useState } from 'react';
import business from '../config/business.json';
import { useLanguage } from '../components/Shell.js';
import { addDays, indiaNow, showDate, timeLabel } from '../lib/booking.js';

const empty = { service: business.services[0].id, name: '', mobile: '', email: '', address: '', dob: '', date: '' };

export default function Home() {
  const { lang, t } = useLanguage();
  const [values, setValues] = useState(empty);
  const [today, setToday] = useState('');
  const [slots, setSlots] = useState(null);
  const [slotNote, setSlotNote] = useState('pickDate');
  const [selected, setSelected] = useState('');
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const title = useRef(null);
  const message = useRef(null);

  useEffect(() => setToday(indiaNow().date), []);

  useEffect(() => {
    let current = true;
    setSlots(null);
    setSlotNote(values.date ? 'loading' : 'pickDate');
    if (!values.date) return;
    fetch(`/api/slots?date=${encodeURIComponent(values.date)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!current) return;
        if (res.ok) {
          setSlots(data.slots);
          setSelected((s) => (data.slots.some((x) => x.time === s && x.state === 'free') ? s : ''));
        } else setSlotNote({ closed: 'closed', date: 'badDate' }[data.error] || 'error');
      })
      .catch(() => current && setSlotNote('error'));
    return () => { current = false; };
  }, [values.date, reload]);

  useEffect(() => { if (note && note.key !== 'taken') message.current?.scrollIntoView({ block: 'center' }); }, [note]);

  const field = (name) => ({
    name, value: values[name], 'aria-invalid': note?.fields?.includes(name) || undefined,
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }));
      if (name === 'date') { setSelected(''); setNote(null); }
    },
  });
  const toForm = () => title.current.scrollIntoView({ behavior: 'smooth' });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...values, time: selected, lang }) });
      const data = await res.json();
      if (res.status === 201) {
        setNote({ key: 'success', data });
        setValues(empty);
        setSelected('');
      } else if (res.status === 409) {
        setNote({ key: 'taken' });
        setSelected('');
        setReload((n) => n + 1);
      } else if (res.status === 400 && data.fields) setNote({ key: 'check', fields: data.fields });
      else setNote({ key: res.status === 429 ? 'tooMany' : 'error' });
    } catch {
      setNote({ key: 'error' });
    }
    setBusy(false);
  }

  function success({ ref, date, time, service, name, notify }) {
    const serviceName = business.services.find((s) => s.id === service)[lang];
    const details = [`${t('ref')}: ${ref}`, `${t('name')}: ${name}`, `${t('service')}: ${serviceName}`, `${t('date')}: ${showDate(date)}`, `${t('time')}: ${timeLabel(time)}`];
    // Channels that are not set up are left out.
    const channels = [['whatsapp', 'WhatsApp'], ['email', t('email')], ['sms', 'SMS']].filter(([key]) => notify[key] !== 'not_configured');
    return (
      <>
        <strong>{t('success')}</strong>
        <div>{`${t('ref')}: ${ref} · ${showDate(date)} · ${timeLabel(time)}`}</div>
        {channels.length > 0 && <ul>{channels.map(([key, label]) => <li key={key}>{label}: {t(notify[key])}</li>)}</ul>}
        <a className="wabtn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${business.whatsapp}?text=${encodeURIComponent(details.join('\n'))}`}>{t('sendWa')}</a>
      </>
    );
  }

  return (
    <>
      <div className="hero">
        <h1>{t('heroTitle')}</h1>
        <p>{t('heroText')}</p>
        <button type="button" className="primary" onClick={toForm}>{t('bookNow')}</button>
      </div>

      <h2>{t('services')}</h2>
      <div className="grid">
        {business.services.map((s) => (
          <article className="card" key={s.id}>
            <h3>{s[lang]}</h3>
            <p>{lang === 'ta' ? s.descTa : s.descEn}</p>
            <button type="button" onClick={() => { setValues((v) => ({ ...v, service: s.id })); toForm(); }}>{t('bookThis')}</button>
          </article>
        ))}
      </div>

      <h2 ref={title}>{t('bookTitle')}</h2>
      <form onSubmit={submit} noValidate>
        <label><span>{t('service')}</span>
          <select {...field('service')}>{business.services.map((s) => <option key={s.id} value={s.id}>{s[lang]}</option>)}</select>
        </label>
        <label><span>{t('name')}</span><input {...field('name')} autoComplete="name" maxLength={60} /></label>
        <label><span>{t('mobile')}</span><input {...field('mobile')} type="tel" autoComplete="tel" maxLength={16} /></label>
        <label><span>{t('email')}</span><input {...field('email')} type="email" autoComplete="email" maxLength={120} /></label>
        <label className="wide"><span>{t('address')}</span><textarea {...field('address')} rows={2} autoComplete="street-address" maxLength={250} /></label>
        <label><span>{t('dob')}</span><input {...field('dob')} type="date" max={today} /></label>
        <label><span>{t('date')}</span><input {...field('date')} type="date" min={today} max={today && addDays(today, business.daysAhead)} /></label>
        <fieldset className="wide">
          <legend>{t('time')}</legend>
          <div className="slots">
            {!slots && <span>{t(slotNote)}</span>}
            {slots?.map((s) => (
              <button type="button" key={s.time} className={s.state} aria-pressed={s.time === selected}
                onClick={() => {
                  if (s.state === 'booked') { setSelected(''); setNote({ key: 'taken' }); }
                  else if (s.state === 'free') { setSelected(s.time); setNote(null); }
                }}>
                {timeLabel(s.time)}{s.state !== 'free' && <small>{t(s.state)}</small>}
              </button>
            ))}
            {slots?.every((s) => s.state !== 'free') && <p className="wide">{t('full')}</p>}
          </div>
        </fieldset>
        <p className="wide small">{t('consent')}</p>
        {note && (
          <div id="message" ref={message} role="alert" className={note.key === 'success' ? 'wide ok' : 'wide'}>
            {note.key === 'success' ? success(note.data) : t(note.key) + (note.fields ? `: ${note.fields.map(t).join(', ')}` : '')}
          </div>
        )}
        <button className="primary wide" disabled={busy}>{t('confirm')}</button>
      </form>
    </>
  );
}
