'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import business from '../config/business.json';
import { T } from '../lib/text.js';

const Language = createContext({ lang: 'en', t: (k) => T.en[k] });
export const useLanguage = () => useContext(Language);

export default function Shell({ children }) {
  const [lang, setLang] = useState('en');
  const path = usePathname();
  useEffect(() => { try { if (localStorage.getItem('lang') === 'ta') setLang('ta'); } catch {} }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const choose = (value) => { setLang(value); try { localStorage.setItem('lang', value); } catch {} };
  const t = (k) => T[lang][k];

  return (
    <Language.Provider value={{ lang, t }}>
      <header>
        <div className="bar">
          <Link className="brand" href="/">
            <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M20 7l3 10 10 3-10 3-3 10-3-10-10-3 10-3z" fill="currentColor" />
            </svg>
            <span>{business.name[lang]}</span>
          </Link>
          <nav>
            {[['/', 'home'], ['/about', 'about'], ['/contact', 'contact']].map(([href, key]) => (
              <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{t(key)}</Link>
            ))}
          </nav>
          <div className="lang" role="group" aria-label="Language">
            <button type="button" aria-pressed={lang === 'en'} onClick={() => choose('en')}>English</button>
            <button type="button" aria-pressed={lang === 'ta'} onClick={() => choose('ta')} lang="ta">தமிழ்</button>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer>{business.name[lang]}</footer>
    </Language.Provider>
  );
}// 'use client';
// import Link from 'next/link';
// import { usePathname } from 'next/navigation';
// import { createContext, useContext, useEffect, useState } from 'react';
// import business from '../config/business.json';
// import { T } from '../lib/text.js';

// const Language = createContext({ lang: 'en', t: (k) => T.en[k] });
// export const useLanguage = () => useContext(Language);

// export default function Shell({ children }) {
//   const [lang, setLang] = useState('en');
//   const path = usePathname();
//   useEffect(() => { try { if (localStorage.getItem('lang') === 'ta') setLang('ta'); } catch {} }, []);
//   useEffect(() => { document.documentElement.lang = lang; }, [lang]);
//   const choose = (value) => { setLang(value); try { localStorage.setItem('lang', value); } catch {} };
//   const t = (k) => T[lang][k];

//   return (
//     <Language.Provider value={{ lang, t }}>
//       <header>
//         <Link className="brand" href="/">{business.name[lang]}</Link>
//         <div className="lang" role="group" aria-label="Language">
//           <button type="button" aria-pressed={lang === 'en'} onClick={() => choose('en')}>English</button>
//           <button type="button" aria-pressed={lang === 'ta'} onClick={() => choose('ta')} lang="ta">தமிழ்</button>
//         </div>
//         <nav>
//           {[['/', 'home'], ['/about', 'about'], ['/contact', 'contact']].map(([href, key]) => (
//             <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{t(key)}</Link>
//           ))}
//         </nav>
//       </header>
//       <main>{children}</main>
//       <footer>{business.name[lang]}</footer>
//     </Language.Provider>
//   );
// }
