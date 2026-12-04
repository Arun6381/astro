'use client';
import business from '../../config/business.json';
import { useLanguage } from '../../components/Shell.js';

export default function About() {
  const { lang, t } = useLanguage();
  return (<><h1>{t('about')}</h1><p>{business.about[lang]}</p></>);
}
