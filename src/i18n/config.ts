export const I18N_API = 'https://rhmanager.site';           // même valeur que API_BASE (évite un import circulaire)
export const LS_KEY = 'rh_lang';
export const DEFAULT_LANG = 'fr' as const;

export type Lang = 'fr' | 'en' | 'ar' | 'es' | 'pt' | 'de' | 'it' | 'zh' | 'ru' | 'tr' | 'sw';

export const LANGUAGES: { code: Lang; native: string; dir: 'ltr' | 'rtl'; locale: string }[] = [
  { code: 'fr', native: 'Français',  dir: 'ltr', locale: 'fr-FR' },
  { code: 'en', native: 'English',   dir: 'ltr', locale: 'en-GB' },
  { code: 'ar', native: 'العربية',   dir: 'rtl', locale: 'ar-u-nu-latn' },   // chiffres latins
  { code: 'es', native: 'Español',   dir: 'ltr', locale: 'es-ES' },
  { code: 'pt', native: 'Português', dir: 'ltr', locale: 'pt-PT' },
  { code: 'de', native: 'Deutsch',   dir: 'ltr', locale: 'de-DE' },
  { code: 'it', native: 'Italiano',  dir: 'ltr', locale: 'it-IT' },
  { code: 'zh', native: '简体中文',    dir: 'ltr', locale: 'zh-CN' },
  { code: 'ru', native: 'Русский',   dir: 'ltr', locale: 'ru-RU' },
  { code: 'tr', native: 'Türkçe',    dir: 'ltr', locale: 'tr-TR' },
  { code: 'sw', native: 'Kiswahili', dir: 'ltr', locale: 'sw-KE' },
];
export const CODES = LANGUAGES.map((l) => l.code);