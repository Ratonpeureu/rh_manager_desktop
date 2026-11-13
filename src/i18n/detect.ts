import { CODES, DEFAULT_LANG, I18N_API, LS_KEY, type Lang } from './config';

export const normalize = (code?: string | null): Lang | null => {
  if (!code) return null;
  const c = code.toLowerCase().split(/[-_]/)[0] as Lang;
  return CODES.includes(c) ? c : null;
};

export const getStoredLang = (): Lang | null => {
  try { return normalize(localStorage.getItem(LS_KEY)); } catch { return null; }
};

/** Le prerender/bots doivent TOUJOURS voir du français (sinon HTML anglais mis en cache). */
const isBot = () => /HeadlessChrome|Prerender|Googlebot|bingbot|Lighthouse|Chrome-Lighthouse/i.test(navigator.userAgent);

export async function detectLanguage(): Promise<Lang> {
  if (isBot()) return 'fr';
  const q = normalize(new URLSearchParams(location.search).get('lang'));
  if (q) return q;
  const stored = getStoredLang();
  if (stored) return stored;
  for (const l of navigator.languages ?? [navigator.language]) {
    const n = normalize(l);
    if (n) return n;
  }
  try {                                                    // secours géographique (rare)
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 1500);
    const r = await fetch(`${I18N_API}/api/i18n/detect`, { signal: ctrl.signal });
    clearTimeout(to);
    return normalize((await r.json())?.lang) ?? DEFAULT_LANG;
  } catch { return DEFAULT_LANG; }
}