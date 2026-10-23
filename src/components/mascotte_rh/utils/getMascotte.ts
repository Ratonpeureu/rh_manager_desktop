import type { MascotSituation } from "@/components/mascotte_rh/types/mascot";
import {
  toolSituations,
  roleSituations,
  stateSituations,
} from "@/components/mascotte_rh/data/mascotSituations";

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

const TOUTES_SITUATIONS: MascotSituation[] = [
  ...(toolSituations ?? []),
  ...(roleSituations ?? []),
  ...(stateSituations ?? []),
];

const SITUATIONS_PAR_ID = new Map<string, MascotSituation>(
  TOUTES_SITUATIONS.map((s) => [s.id, s]),
);

export function getSituationsIds(): string[] {
  return [...SITUATIONS_PAR_ID.keys()];
}

/**
 * Retourne toujours une situation valide, ou `undefined` si les données
 * de mascotte sont vides / mal chargées. Les appelants doivent gérer ce cas :
 * une mascotte manquante ne doit jamais casser une page.
 */
export function getMascotte(slug?: string): MascotSituation | undefined {
  const id = slug ? MASCOTTE_PAR_SLUG[slug] : undefined;

  const trouvee =
    (id ? SITUATIONS_PAR_ID.get(id) : undefined) ??
    SITUATIONS_PAR_ID.get("dashboard") ??
    TOUTES_SITUATIONS[0];

  if (!trouvee && import.meta.env.DEV) {
    console.warn(
      `[mascotte] getMascotte(${JSON.stringify(slug)}) : aucune situation trouvée. ` +
        `Ids disponibles : ${getSituationsIds().join(", ") || "(aucun)"}`,
    );
  }

  return trouvee;
}