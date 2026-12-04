'use client';
import business from '../../config/business.json';
import { useLanguage } from '../../components/Shell.js';

export default function Contact() {
  const { lang, t } = useLanguage();
  return (
    <>
      <h1>{t('contact')}</h1>
      <dl>
        <dt>{t('phone')}</dt><dd><a href={`tel:${business.phone.replace(/\s/g, '')}`}>{business.phone}</a></dd>
        <dt>WhatsApp</dt><dd><a href={`https://wa.me/${business.whatsapp}`} target="_blank" rel="noopener noreferrer">{t('chat')}</a></dd>
        <dt>{t('email')}</dt><dd><a href={`mailto:${business.email}`}>{business.email}</a></dd>
        <dt>{t('address')}</dt><dd>{business.address[lang]}</dd>
        <dt>{t('hours')}</dt><dd>{business.hours[lang]}</dd>
      </dl>
    </>
  );
}
