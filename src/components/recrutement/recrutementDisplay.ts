import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
// Fonctions d'affichage uniquement (formatage, libellés de statut).
// Aucune règle métier : toutes les valeurs proviennent du backend.

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(appLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function formatDate(value?: string | null, fallback = "—"): string {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(appLocale(), {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export function getInitials(name?: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return parts.
  slice(0, 2).
  map((part) => part.charAt(0).toUpperCase()).
  join("");
}

export type CampaignStatusMeta = {
  label: string;
  className: string;
  dotClassName: string;
};

export function getCampaignStatusMeta(statut: string): CampaignStatusMeta {
  const statuses: Record<string, CampaignStatusMeta> = {
    active: {
      label: tt("Active"),
      className: "tag-success",
      dotClassName: "bg-emerald-500"
    },
    en_pause: {
      label: tt("En pause"),
      className: "tag border-amber-200 bg-amber-50 text-amber-800",
      dotClassName: "bg-amber-500"
    },
    cloturee: {
      label: tt("Clôturée"),
      className: "tag",
      dotClassName: "bg-ink-400"
    },
    archivee: {
      label: tt("Archivée"),
      className: "tag",
      dotClassName: "bg-ink-300"
    }
  };
  return (
    statuses[statut] ?? {
      label: statut || "—",
      className: "tag",
      dotClassName: "bg-ink-300"
    });

}