import { appLocale } from '@/i18n/format';
// Formatage d'affichage uniquement — aucune transformation des valeurs
// renvoyées .

const nf0 = new Intl.NumberFormat(appLocale(), { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat(appLocale(), { maximumFractionDigits: 2 });

export function formatNombre(v: number): string {
  return Number.isInteger(v) ? nf0.format(v) : nf2.format(v);
}

export function formatFcfa(v: number): string {
  return `${formatNombre(v)} FCFA`;
}

export function formatPourcent(v: number): string {
  return `${formatNombre(v)} %`;
}

/** Détermine l'unité d'une valeur à partir du suffixe de sa clé backend. */
export function formatValeurParCle(cle: string, valeur: unknown): string {
  if (valeur === null || valeur === undefined || valeur === "") return "—";
  if (typeof valeur === "boolean") return valeur ? "Oui" : "Non";
  if (typeof valeur === "number") {
    if (/_fcfa(_par_an)?$/.test(cle) || /_fcfa_/.test(cle)) {
      return formatFcfa(valeur);
    }
    if (/_pct$/.test(cle) || /_pct_/.test(cle)) return formatPourcent(valeur);
    return formatNombre(valeur);
  }
  return String(valeur);
}

/** Transforme une clé backend en libellé lisible, sans rien inventer. */
export function humaniserCle(cle: string): string {
  const nettoye = cle
    .replace(/_fcfa_par_an$/, " (FCFA / an)")
    .replace(/_fcfa$/, " (FCFA)")
    .replace(/_pct$/, " (%)")
    .replace(/_/g, " ")
    .trim();
  return nettoye.charAt(0).toUpperCase() + nettoye.slice(1);
}

/** Clés dont la valeur porte le résultat principal d'un calculateur. */
const CLES_PRINCIPALES = [
  "total_impots_mensuel_fcfa",
  "salaire_net_apres_impot_fcfa",
  "salaire_net_avant_impot_fcfa",
  "cout_total_employeur_fcfa",
  "total_cotisations_ipres_fcfa",
  "total_cotisations_employeur_css_fcfa",
  "pension_mensuelle_finale_fcfa",
  "indemnite_fcfa",
  "indemnite_compensatrice_fcfa",
  "indemnite_deces_fcfa",
  "indemnite_journaliere_fcfa",
  "indemnite_totale_fcfa",
  "rente_annuelle_totale_fcfa",
  "total_rentes_fcfa",
  "total_jours_conge_ouvrables",
  "allocation_conge_fcfa",
];

export function estClePrincipale(cle: string): boolean {
  return CLES_PRINCIPALES.includes(cle);
}
