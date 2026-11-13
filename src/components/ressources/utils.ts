import type { ArbreNoeud } from "@/lib/api/ressources_api";
import { appLocale } from '@/i18n/format';

/** 5 Mo — TAILLE_MAX_OCTETS côté service. */
export const TAILLE_MAX_OCTETS = 5 * 1024 * 1024;

/**
 * Extensions annoncées par le message d'erreur du back
 * (PDF, Word, Excel, PowerPoint, OpenDocument).
 */
export const EXTENSIONS_ACCEPTEES = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".odt",
  ".ods",
  ".odp",
];

export function formatTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(appLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function messageErreur(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === "string") return e;
  return "Une erreur est survenue.";
}

/** Ne conserve que les noeuds correspondant au filtre, ou ayant un descendant qui correspond. */
export function filtrerArbre(noeuds: ArbreNoeud[], q: string): ArbreNoeud[] {
  const t = q.trim().toLowerCase();
  if (!t) return noeuds;

  const rec = (n: ArbreNoeud): ArbreNoeud | null => {
    const enfants = n.enfants
      .map(rec)
      .filter((x): x is ArbreNoeud => x !== null);
    const correspond =
      n.libelle.toLowerCase().includes(t) ||
      (n.types_suggeres ?? []).some((ty) => ty.toLowerCase().includes(t));
    if (correspond || enfants.length > 0) return { ...n, enfants };
    return null;
  };

  return noeuds.map(rec).filter((x): x is ArbreNoeud => x !== null);
}

export function tousLesIds(noeuds: ArbreNoeud[]): string[] {
  return noeuds.flatMap((n) => [n.id, ...tousLesIds(n.enfants)]);
}

/** Chemin d'ids depuis la racine jusqu'au noeud cible (inclus), ou null. */
export function cheminVers(
  noeuds: ArbreNoeud[],
  cibleId: string,
): string[] | null {
  for (const n of noeuds) {
    if (n.id === cibleId) return [n.id];
    const sous = cheminVers(n.enfants, cibleId);
    if (sous) return [n.id, ...sous];
  }
  return null;
}

export function trouverNoeud(
  noeuds: ArbreNoeud[],
  id: string,
): ArbreNoeud | null {
  for (const n of noeuds) {
    if (n.id === id) return n;
    const sous = trouverNoeud(n.enfants, id);
    if (sous) return sous;
  }
  return null;
}

export const LIBELLE_EXTENSION: Record<string, string> = {
  pdf: "PDF", doc: "Word", docx: "Word", odt: "OpenDocument Texte",
  xls: "Excel", xlsx: "Excel", ods: "OpenDocument Calc",
  ppt: "PowerPoint", pptx: "PowerPoint",
};

export function libelleExtension(extension: string): string {
  return LIBELLE_EXTENSION[extension.toLowerCase()] ?? extension.toUpperCase();
}

export function descriptionDocument(
  titre: string,
  description: string | null,
  extension: string,
  categorieLibelle: string,
): string {
  const type = libelleExtension(extension);
  const texte =
    description ||
    `Téléchargez gratuitement le modèle « ${titre} » au format ${type}, dans la catégorie ${categorieLibelle}. Document prêt à l'emploi pour la gestion RH au Sénégal.`;
  return texte.slice(0, 300);
}

export function descriptionCategorie(
  libelle: string,
  description: string | null,
): string {
  const texte =
    description ||
    `Modèles et documents RH gratuits — ${libelle}. Téléchargez des documents prêts à l'emploi pour la gestion des ressources humaines au Sénégal.`;
  return texte.slice(0, 300);
}



