// hooks/useCalcul.ts
import { useCallback, useRef, useState } from "react";
import type { CalculResultat } from "@/lib/calculator_api";

interface EtatCalcul {
  resultat: CalculResultat | null;
  chargement: boolean;
  erreur: string | null;
}

/**
 * Enveloppe un appel de calculateur backend : gestion du chargement, de
 * l'erreur renvoyée par l'API et du résultat. Aucun calcul local.
 */
export function useCalcul<TBody>(
  appel: (body: TBody) => Promise<CalculResultat>,
) {
  const [etat, setEtat] = useState<EtatCalcul>({
    resultat: null,
    chargement: false,
    erreur: null,
  });
  const requete = useRef(0);

  const lancer = useCallback(
    async (body: TBody) => {
      const id = ++requete.current;
      setEtat((e) => ({ ...e, chargement: true, erreur: null }));
      try {
        const data = await appel(body);
        if (requete.current !== id) return;
        setEtat({ resultat: data, chargement: false, erreur: null });
      } catch (e: any) {
        if (requete.current !== id) return;
        setEtat({
          resultat: null,
          chargement: false,
          erreur: e?.message || "Calcul impossible",
        });
      }
    },
    [appel],
  );

  const reinitialiser = useCallback(() => {
    requete.current++;
    setEtat({ resultat: null, chargement: false, erreur: null });
  }, []);

  return { ...etat, lancer, reinitialiser };
}
