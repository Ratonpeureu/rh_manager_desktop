import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Dates ──────────────────────────────────────────────────────────────

/** Format date FR : "12 mars 2025" (par défaut). Accepte ISO string, Date, null. */
export function formatDateFR(
  value: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'long', year: 'numeric' },
): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', options).format(d);
}

/** Format date + heure FR : "12 mars 2025 à 14:30". */
export function formatDateTimeFR(
  value: string | Date | null | undefined,
): string {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '—';
  const date = new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
  }).format(d);
  const time = new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit', minute: '2-digit',
  }).format(d);
  return `${date} à ${time}`;
}

// ── Monnaie ───────────────────────────────────────────────────────────

/** Format FCFA : 50000 → "50 000 FCFA". */
export function formatFCFA(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return '— FCFA';
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(value))} FCFA`;
}

const EUR_RATE = 655.957;

export function fcfaToEur(fcfa: number): number {
  return Math.round((fcfa / EUR_RATE) * 100) / 100;
}

export function formatEUR(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return '— €';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(value);
}