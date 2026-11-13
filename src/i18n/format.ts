import { LANGUAGES, DEFAULT_LANG } from './config';
import { getLang } from './translate';

export const appLocale = (): string => LANGUAGES.find((l) => l.code === getLang())?.locale ?? 'fr-FR';

/** m0 = 0..11 */
export const monthName = (m0: number, style: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat(appLocale(), { month: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2021, m0, 1)));

/** i = 0 (lundi) .. 6 (dimanche) */
export const weekdayName = (i: number, style: 'long' | 'short' | 'narrow' = 'short') =>
  new Intl.DateTimeFormat(appLocale(), { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2021, 0, 4 + i)));

const FR_DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const weekdayFromFr = (frName: string, style: 'long' | 'short' = 'long') => {
  const i = FR_DAYS.indexOf((frName || '').toLowerCase());
  return i < 0 ? frName : weekdayName(i, style);
};

export const fmtNum = (n: number, o?: Intl.NumberFormatOptions) => new Intl.NumberFormat(appLocale(), o).format(n);

/** Remplace les 3 copies de fmtRelative (Dashboard, Visio, …) */
export function relTime(iso?: string | null): string {
  if (!iso) return '—';
  const diff = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(appLocale(), { numeric: 'auto' });
  const a = Math.abs(diff);
  if (a < 60) return rtf.format(0, 'second');
  if (a < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (a < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}
export { DEFAULT_LANG };