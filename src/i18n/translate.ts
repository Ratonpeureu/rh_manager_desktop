import i18next from 'i18next';

const interp = (s: string, o?: Record<string, unknown>) =>
  o ? s.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (k in o ? String(o[k]) : `{{${k}}}`)) : s;

/** Traduit. La clé EST le texte français : fallback automatique en français. */
export function tt(key: string, opts?: Record<string, unknown>): string {
  if (!i18next.isInitialized) return interp(key, opts);
  const r = (i18next.t as any)(key, { defaultValue: key, ...opts });
  return typeof r === 'string' ? r : key;
}

/** Marqueur d'extraction (identité) : pour les listes dont les valeurs partent au backend
 *  mais s'affichent traduites : N_('Technologies') puis tt(valeur) à l'affichage. */
export const N_ = <T extends string>(s: T): T => s;

export const getLang = (): string => (i18next.language || 'fr').split('-')[0];