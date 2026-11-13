import i18next from 'i18next';
import { api, getToken } from '@/lib/api';
import { I18nBackend } from './backend';
import { CODES, DEFAULT_LANG, LANGUAGES, LS_KEY, type Lang } from './config';
import { detectLanguage, getStoredLang, normalize } from './detect';

export const currentLang = (): Lang => ((i18next.language || DEFAULT_LANG).split('-')[0] as Lang);

function applyDocument(lng: Lang) {
  const meta = LANGUAGES.find((l) => l.code === lng)!;
  document.documentElement.lang = lng;
  document.documentElement.dir = meta.dir;
  if (lng === 'ar') {
    void import('@fontsource/noto-sans-arabic/400.css');
    void import('@fontsource/noto-sans-arabic/500.css');
    void import('@fontsource/noto-sans-arabic/700.css');
  }
}

/* ── Chaînes non repérées à l'extraction : remontées au backend (connecté seulement) ── */
const pending = new Set<string>(); const sent = new Set<string>(); let timer: number | undefined;
function reportMissing(key: string) {
  if (!getToken() || sent.has(key)) return;
  sent.add(key); pending.add(key);
  clearTimeout(timer); timer = window.setTimeout(flush, 3000);
}
async function flush() {
  const keys = [...pending].slice(0, 50); keys.forEach((k) => pending.delete(k));
  if (!keys.length) return;
  try { await api('/api/i18n/missing', { method: 'POST', body: { keys }, rawJson: true }); } catch { /* ignore */ }
  if (pending.size) timer = window.setTimeout(flush, 3000);
}

export async function initI18n(): Promise<void> {
  const lng = await detectLanguage();
  applyDocument(lng);
  await i18next.use(I18nBackend as any).init({
    lng, fallbackLng: DEFAULT_LANG, supportedLngs: CODES, load: 'currentOnly',
    ns: ['translation'], defaultNS: 'translation',
    keySeparator: false, nsSeparator: false,              // le texte français est la clé
    returnEmptyString: false,
    interpolation: { escapeValue: false },                 // React échappe déjà
    saveMissing: true,
    missingKeyHandler: (lngs: readonly string[], _ns: string, key: string) => { if (lngs[0] !== 'fr') reportMissing(key); },
  });
}

/** Changer de langue = persister puis recharger (cohérence totale des constantes de module). */
export async function setLanguage(code: Lang) {
  try { localStorage.setItem(LS_KEY, code); } catch { /* ignore */ }
  if (getToken()) { try { await api('/auth/profile/me', { method: 'PUT', body: { langue: code }, rawJson: true }); } catch { /* ignore */ } }
  window.location.reload();
}

/** À appeler après un login réussi. Retourne true si un reload a été déclenché. */
export async function syncLanguageAfterLogin(): Promise<boolean> {
  try {
    const stored = getStoredLang();
    if (stored) { await api('/auth/profile/me', { method: 'PUT', body: { langue: stored }, rawJson: true }); return false; }
    const prof = await api('/auth/profile/me');
    const l = normalize(prof?.langue);
    if (l && l !== currentLang()) { localStorage.setItem(LS_KEY, l); window.location.reload(); return true; }
  } catch { /* ignore */ }
  return false;
}