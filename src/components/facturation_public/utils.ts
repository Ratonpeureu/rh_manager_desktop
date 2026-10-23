import type {
  ChampsDetectes,
  GenererFacturePublicBody,
  LigneDetectee,
  ScanReussi,
  TotauxDetectes,
} from "@/lib/api/facturation_public";

export const EASE = [0.23, 1, 0.32, 1] as const;

export function messageErreur(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === "string" && e.trim()) return e;
  return "Une erreur est survenue. Réessayez.";
}

export function formatTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

export function formatPourcentage(valeur: number): string {
  return `${Math.round(valeur * 100)} %`;
}

export function libelleChamp(cle: string): string {
  const propre = cle.replace(/_/g, " ").trim();
  return propre.charAt(0).toUpperCase() + propre.slice(1);
}

export function valeurLisible(valeur: unknown): string {
  if (valeur === null || valeur === undefined || valeur === "") return "—";
  if (typeof valeur === "string") return valeur;
  if (typeof valeur === "number" || typeof valeur === "boolean")
    return String(valeur);
  return JSON.stringify(valeur);
}

export function nombre(valeur: string, defaut: number): number {
  const n = Number(String(valeur).replace(",", "."));
  return Number.isFinite(n) ? n : defaut;
}

let compteurLignes = 0;
export function nouvelIdLigne(): string {
  compteurLignes += 1;
  return `ligne-${compteurLignes}`;
}

// ── Devises — liste de confort pour un <select>, jamais une contrainte.
// Le champ reste un texte libre éditable : n'importe quel code ISO ou
// symbole tapé par l'utilisateur est accepté et transmis tel quel au
// backend. Rien n'est figé sur FCFA ou une devise unique. ──

export interface OptionDevise {
  code: string;
  libelle: string;
}

export const DEVISES_COURANTES: OptionDevise[] = [
  { code: "XOF", libelle: "XOF — Franc CFA (BCEAO)" },
  { code: "EUR", libelle: "EUR — Euro" },
  { code: "USD", libelle: "USD — Dollar américain" },
  { code: "GBP", libelle: "GBP — Livre sterling" },
  { code: "MAD", libelle: "MAD — Dirham marocain" },
  { code: "XAF", libelle: "XAF — Franc CFA (BEAC)" },
  { code: "CAD", libelle: "CAD — Dollar canadien" },
  { code: "NGN", libelle: "NGN — Naira" },
  { code: "GNF", libelle: "GNF — Franc guinéen" },
];

/** Normalise une devise détectée  pour l'affichage du select —
 * si le code n'est pas dans la liste de confort, on le garde tel quel
 * (le select doit accepter une saisie libre, voir composant). */
export function deviseConnueOuBrute(code: string | null | undefined): string {
  if (!code) return "";
  return code.trim().toUpperCase();
}

// ── Formulaire (état local de l'étape de correction) ──

export interface LigneFormulaire {
  id: string;
  description: string;
  quantite: string;
  prix_unitaire_ht: string;
  taux_tva: string;
}

export interface FormulaireFacturePublique {
  entreprise_nom: string;
  entreprise_adresse: string;
  entreprise_telephone: string;
  entreprise_email: string;
  client_nom: string;
  client_raison_sociale: string;
  client_adresse: string;
  client_ninea: string;
  numero: string;
  date_emission: string;
  date_echeance: string;
  conditions_paiement: string;
  notes: string;
  /** Code devise — vide par défaut si le scan n'a rien détecté : l'utilisateur
   * doit alors la choisir/saisir lui-même plutôt que de se voir imposer XOF. */
  devise: string;
  lignes: LigneFormulaire[];
}

export function ligneVide(): LigneFormulaire {
  return {
    id: nouvelIdLigne(),
    description: "",
    quantite: "1",
    prix_unitaire_ht: "0",
    taux_tva: "18",
  };
}

export function formulaireVide(): FormulaireFacturePublique {
  return {
    entreprise_nom: "",
    entreprise_adresse: "",
    entreprise_telephone: "",
    entreprise_email: "",
    client_nom: "",
    client_raison_sociale: "",
    client_adresse: "",
    client_ninea: "",
    numero: "",
    date_emission: "",
    date_echeance: "",
    conditions_paiement: "",
    notes: "",
    devise: "",
    lignes: [ligneVide()],
  };
}

function texte(valeur: unknown): string {
  return typeof valeur === "string" ? valeur : "";
}

function texteNombre(valeur: unknown, defaut: string): string {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return String(valeur);
  if (typeof valeur === "string" && valeur.trim() !== "") return valeur;
  return defaut;
}

/**
 * Pré-remplissage depuis le scan — CORRIGÉ : les montants détectés par le
 * backend (quantite, prix_unitaire_ht, taux_tva) sont désormais repris tels
 * quels dans le formulaire, au lieu d'être jetés au profit d'un "0" par
 * défaut. L'utilisateur les corrige s'ils sont faux, mais part d'une base
 * réelle plutôt que de zéros silencieux qui cassaient le PDF final.
 *
 * La devise est également pré-remplie si détectée 
 * (totaux_detectes.devise) — sinon laissée vide pour forcer un choix
 * explicite plutôt que d'imposer XOF par défaut.
 */
export function prefillDepuisScan(
  resultat: ScanReussi,
): FormulaireFacturePublique {
  const champs: ChampsDetectes = resultat.champs_detectes ?? {};
  const totaux: TotauxDetectes = resultat.totaux_detectes ?? {};
  const lignes: LigneDetectee[] = Array.isArray(resultat.lignes_detectees)
    ? resultat.lignes_detectees
    : [];

  const base = formulaireVide();

  return {
    ...base,
    entreprise_nom: texte(champs.emetteur_nom),
    client_nom: texte(champs.client_nom),
    date_emission: texte(champs.date_emission),
    devise: deviseConnueOuBrute(totaux.devise as string | null | undefined),
    lignes:
      lignes.length > 0
        ? lignes.map((l) => ({
            id: nouvelIdLigne(),
            description: texte(l.description),
            quantite: texteNombre(l.quantite, "1"),
            prix_unitaire_ht: texteNombre(l.prix_unitaire_ht, "0"),
            taux_tva: texteNombre(l.taux_tva, "18"),
          }))
        : base.lignes,
  };
}

/** Traduction 1:1 du formulaire vers GenererFacturePublicBody. */
export function versBodyPdf(
  f: FormulaireFacturePublique,
): GenererFacturePublicBody {
  return {
    entreprise_nom: f.entreprise_nom,
    entreprise_adresse: f.entreprise_adresse,
    entreprise_telephone: f.entreprise_telephone,
    entreprise_email: f.entreprise_email,
    client_nom: f.client_nom,
    client_raison_sociale: f.client_raison_sociale || null,
    client_adresse: f.client_adresse,
    client_ninea: f.client_ninea || null,
    numero: f.numero || null,
    date_emission: f.date_emission,
    date_echeance: f.date_echeance || null,
    conditions_paiement: f.conditions_paiement || null,
    notes: f.notes || null,
    devise: f.devise ? f.devise.trim().toUpperCase() : null,
    lignes: f.lignes.map((l) => ({
      description: l.description,
      quantite: nombre(l.quantite, 1),
      prix_unitaire_ht: nombre(l.prix_unitaire_ht, 0),
      taux_tva: nombre(l.taux_tva, 18),
    })),
  };
}