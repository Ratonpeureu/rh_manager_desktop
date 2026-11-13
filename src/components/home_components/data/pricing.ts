import { appLocale } from '@/i18n/format';
export const PRIX_PAR_EMPLOYE = 2000; // FCFA / employé / mois
export const PRIX_FORFAIT = 25000; // FCFA / mois (employés illimités)

export const PALIERS = [1, 3, 6, 12];
export const DUREES = [1, 3, 6, 12];

export function formatFCFA(value: number): string {
  return `${new Intl.NumberFormat(appLocale()).format(value)} FCFA`;
}

/** Mois offerts sur les longs engagements. */
export function moisOfferts(mois: number): number {
  if (mois === 12) return 2;
  if (mois === 6) return 1;
  return 0;
}