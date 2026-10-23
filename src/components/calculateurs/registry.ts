import type { ComponentType } from "react";
import {
  Banknote,
  Coins,
  HeartPulse,
  Landmark,
  PiggyBank,
  Plane,
  Receipt,
  ShieldAlert,
  Sunset,
  UserMinus,
  UserX,
  Umbrella } from
"lucide-react";
import { CalculateurBrutNet } from "./CalculateurBrutNet";
import { CalculateurIpres } from "./CalculateurIpres";
import { CalculateurIpresPension } from "./CalculateurIpresPension";
import { CalculateurCss } from "./CalculateurCss";
import { CalculateurIrTrimf } from "./CalculateurIrTrimf";
import { CalculateurConges } from "./CalculateurConges";
import { CalculateurIndemniteLicenciement } from "./CalculateurIndemniteLicenciement";
import { CalculateurIndemniteRetraite } from "./CalculateurIndemniteRetraite";
import { CalculateurIndemnitePreavis } from "./CalculateurIndemnitePreavis";
import { CalculateurIndemniteDeces } from "./CalculateurIndemniteDeces";
import { CalculateurIndemniteDeplacement } from "./CalculateurIndemniteDeplacement";
import { CalculateurIndemniteAccidentTravail } from "./CalculateurIndemniteAccidentTravail";
import type { MascotSituation } from "@/components/mascotte_rh/types/mascot";
import {
  toolSituations,
  roleSituations,
  stateSituations,
} from "@/components/mascotte_rh/data/mascotSituations";

export interface CalculateurDef {
  slug: string;
  titre: string;
  /** Décrit uniquement l'endpoint appelé, aucune promesse de résultat. */
  chapo: string;
  endpoint: string;
  famille: "Paie" | "Cotisations" | "Indemnités" | "Congés";
  Icone: ComponentType<{className?: string;"aria-hidden"?: boolean;}>;
  Composant: ComponentType;
}

export const CALCULATEURS: CalculateurDef[] = [
{
  slug: "brut-net",
  titre: "Brut / Net",
  chapo:
  "Du salaire de base au net, avec cotisations salariales, charges employeur et, en option, IR/TRIMF.",
  endpoint: "POST /api/calculator/brut-net",
  famille: "Paie",
  Icone: Banknote,
  Composant: CalculateurBrutNet
},
{
  slug: "ir-trimf",
  titre: "IR / TRIMF",
  chapo:
  "Impôt sur le revenu et TRIMF à partir du brut, des cotisations salariales et de la situation familiale.",
  endpoint: "POST /api/calculator/ir-trimf",
  famille: "Paie",
  Icone: Receipt,
  Composant: CalculateurIrTrimf
},
{
  slug: "ipres",
  titre: "Cotisation IPRES",
  chapo:
  "Parts salariale et employeur du régime général et, pour les cadres, du régime complémentaire.",
  endpoint: "POST /api/calculator/ipres",
  famille: "Cotisations",
  Icone: Landmark,
  Composant: CalculateurIpres
},
{
  slug: "ipres-pension",
  titre: "Simulation pension IPRES",
  chapo:
  "Montant de pension à la liquidation à partir des points acquis, de l'âge et de la carrière.",
  endpoint: "POST /api/calculator/ipres/simulation-pension",
  famille: "Cotisations",
  Icone: PiggyBank,
  Composant: CalculateurIpresPension
},
{
  slug: "css",
  titre: "Cotisations CSS",
  chapo:
  "Prestations familiales, AT/MP et estimation des allocations familiales.",
  endpoint: "POST /api/calculator/css",
  famille: "Cotisations",
  Icone: Coins,
  Composant: CalculateurCss
},
{
  slug: "conges",
  titre: "Congés payés",
  chapo:
  "Jours acquis, majorations et allocation de congé sur la période de référence.",
  endpoint: "POST /api/calculator/conges",
  famille: "Congés",
  Icone: Umbrella,
  Composant: CalculateurConges
},
{
  slug: "indemnite-licenciement",
  titre: "Indemnité de licenciement",
  chapo:
  "Indemnité par tranches d'ancienneté, avec traitement du cas de faute lourde.",
  endpoint: "POST /api/calculator/indemnite/licenciement",
  famille: "Indemnités",
  Icone: UserMinus,
  Composant: CalculateurIndemniteLicenciement
},
{
  slug: "indemnite-retraite",
  titre: "Indemnité de retraite",
  chapo: "Indemnité de départ à la retraite par tranches d'ancienneté.",
  endpoint: "POST /api/calculator/indemnite/retraite",
  famille: "Indemnités",
  Icone: Sunset,
  Composant: CalculateurIndemniteRetraite
},
{
  slug: "indemnite-preavis",
  titre: "Indemnité de préavis",
  chapo:
  "Durée de préavis selon la catégorie et indemnité compensatrice des jours non effectués.",
  endpoint: "POST /api/calculator/indemnite/preavis",
  famille: "Indemnités",
  Icone: UserX,
  Composant: CalculateurIndemnitePreavis
},
{
  slug: "indemnite-deces",
  titre: "Indemnité de décès",
  chapo:
  "Indemnité due aux ayants droit et frais funéraires minimum, sous condition d'ancienneté.",
  endpoint: "POST /api/calculator/indemnite/deces",
  famille: "Indemnités",
  Icone: HeartPulse,
  Composant: CalculateurIndemniteDeces
},
{
  slug: "indemnite-deplacement",
  titre: "Indemnité de déplacement",
  chapo:
  "Indemnité journalière selon la catégorie, la formule retenue et le taux horaire de base.",
  endpoint: "POST /api/calculator/indemnite/deplacement",
  famille: "Indemnités",
  Icone: Plane,
  Composant: CalculateurIndemniteDeplacement
},
{
  slug: "indemnite-accident-travail",
  titre: "Accident du travail",
  chapo:
  "Indemnité journalière, rente d'incapacité permanente ou rente aux ayants droit.",
  endpoint: "POST /api/calculator/indemnite/accident-travail",
  famille: "Indemnités",
  Icone: ShieldAlert,
  Composant: CalculateurIndemniteAccidentTravail
}];


export const FAMILLES: CalculateurDef["famille"][] = [
"Paie",
"Cotisations",
"Indemnités",
"Congés"];


export function getCalculateur(slug?: string): CalculateurDef | undefined {
  return CALCULATEURS.find((c) => c.slug === slug);
}


/* ---------------------------------------------------------------- */
/* Mascotte attitrée par calculateur                                  */
/* ---------------------------------------------------------------- */

const TOUTES_SITUATIONS: MascotSituation[] = [
  ...toolSituations,
  ...roleSituations,
  ...stateSituations,
];

const SITUATIONS_PAR_ID = new Map(TOUTES_SITUATIONS.map((s) => [s.id, s]));

export function getMascotte(slug: string): MascotSituation {
  const id = MASCOTTE_PAR_SLUG[slug];
  const trouvee =
    (id && SITUATIONS_PAR_ID.get(id)) ??
    SITUATIONS_PAR_ID.get("dashboard") ??
    TOUTES_SITUATIONS[0];

  if (!trouvee) {
    throw new Error(
      `getMascotte("${slug}") : aucune situation disponible. ` +
      `Ids connus : ${[...SITUATIONS_PAR_ID.keys()].join(", ")}`
    );
  }
  return trouvee;
}
/** slug du calculateur -> id de la pose de Mor */
export const MASCOTTE_PAR_SLUG: Record<string, string> = {
  "brut-net": "salaire",
  "ir-trimf": "facture",
  ipres: "ipres",
  "ipres-pension": "dashboard",
  css: "css",
  conges: "conges",
  "indemnite-licenciement": "indemnite",
  "indemnite-retraite": "ipres",
  "indemnite-preavis": "rh",
  "indemnite-deces": "indemnite",
  "indemnite-deplacement": "indemnite",
  "indemnite-accident-travail": "css",
};

