import { createContext, useContext, useState, useEffect } from 'react';
import { t as translate } from '../utils/translations';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('boulevard-lang') || 'ar');

  useEffect(() => {
    localStorage.setItem('boulevard-lang', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = () => setLang(prev => prev === 'ar' ? 'en' : 'ar');
  const t = (key) => translate(key, lang);
  const isAr = lang === 'ar';

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, t, isAr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
