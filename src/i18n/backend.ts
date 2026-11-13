import type { BackendModule } from 'i18next';
import { I18N_API } from './config';

type Cache = { etag: string; at: number; data: Record<string, string> };
const KEY = (l: string) => `rh_i18n_v1_${l}`;
const FRESH_MS = 10 * 60 * 1000;
const read = (l: string): Cache | null => { try { return JSON.parse(localStorage.getItem(KEY(l)) || 'null'); } catch { return null; } };
const write = (l: string, c: Cache) => { try { localStorage.setItem(KEY(l), JSON.stringify(c)); } catch { /* quota */ } };

export const I18nBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(language: string, _ns: string, callback: (err: any, data: any) => void) {
    const cached = read(language);
    if (cached && Date.now() - cached.at < FRESH_MS) return callback(null, cached.data);

    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 6000);
    fetch(`${I18N_API}/api/i18n/catalog/${language}`, {
      headers: cached?.etag ? { 'If-None-Match': cached.etag } : {},
      signal: ctrl.signal,
    })
      .then(async (r) => {
        clearTimeout(to);
        if (r.status === 304 && cached) { write(language, { ...cached, at: Date.now() }); return callback(null, cached.data); }
        if (!r.ok) throw new Error(String(r.status));
        const data = await r.json();
        write(language, { etag: r.headers.get('etag') || '', at: Date.now(), data });
        callback(null, data);
      })
      .catch(() => { clearTimeout(to); callback(null, cached?.data ?? {}); });   // hors-ligne / erreur → cache ou français
  },
};