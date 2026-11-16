import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Lang } from '../api/valorant';
import enUS from './locales/en-US';
import esES from './locales/es-ES';
import ptBR from './locales/pt-BR';

export const LANGS: Lang[] = ['pt-BR', 'en-US', 'es-ES'];
const LANG_KEY = 'vlb:lang';

export function readLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY) as Lang | null;
    if (v && LANGS.includes(v)) return v;
  } catch {
    /* storage blocked */
  }
  const nav = navigator.language?.toLowerCase() ?? '';
  if (nav.startsWith('es')) return 'es-ES';
  if (nav.startsWith('en')) return 'en-US';
  return 'pt-BR';
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* storage blocked */
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    'pt-BR': { translation: ptBR },
    'en-US': { translation: enUS },
    'es-ES': { translation: esES },
  },
  lng: readLang(),
  fallbackLng: 'pt-BR',
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});

/** Locale for Intl number/date formatting, following the active UI language. */
export const locale = () => i18n.language || 'pt-BR';

export default i18n;
