import { useCallback, useEffect, useRef, useState } from "react";
import {
  getResultatScanPublic,
  scannerFacturePublic,
  type ScanReussi,
} from "@/lib/api/facturation_public";
import { messageErreur } from "./utils";

/** Intervalle de sondage de GET /scan/resultat/{task_id}. */
export const INTERVALLE_POLL_MS = 2000;

export type EtatScan = "inactif" | "envoi" | "analyse" | "pret" | "echec";

interface RetourUseScanFacture {
  etat: EtatScan;
  taskId: string | null;
  statut: string | null;
  resultat: ScanReussi | null;
  erreur: string | null;
  lancer: (file: File) => Promise<void>;
  reinitialiser: () => void;
}

/**
 * Transport uniquement : POST /scan puis sondage de /scan/resultat/{task_id}
 * jusqu'à SUCCESS ou FAILURE. Aucune interprétation du résultat.
 */
export function useScanFacture(): RetourUseScanFacture {
  const [etat, setEtat] = useState<EtatScan>("inactif");
  const [taskId, setTaskId] = useState<string | null>(null);
  const [statut, setStatut] = useState<string | null>(null);
  const [resultat, setResultat] = useState<ScanReussi | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const actif = useRef(true);
  const minuteur = useRef<number | null>(null);

  const stopper = useCallback(() => {
    if (minuteur.current !== null) {
      window.clearTimeout(minuteur.current);
      minuteur.current = null;
    }
  }, []);

  useEffect(() => {
    actif.current = true;
    return () => {
      actif.current = false;
      stopper();
    };
  }, [stopper]);

  const sonder = useCallback(
    async (id: string) => {
      try {
        const reponse = await getResultatScanPublic(id);
        if (!actif.current) return;

        if (reponse.state === "SUCCESS") {
          const brut = (reponse as { result: unknown }).result as
            | ScanReussi
            | { ok: false; erreur: string };
          if (brut && brut.ok === true) {
            setResultat(brut);
            setStatut(null);
            setEtat("pret");
          } else {
            setErreur(
              (brut as { erreur?: string })?.erreur ??
                "Aucun contenu n'a pu etre extrait de cette image.",
            );
            setEtat("echec");
          }
          return;
        }

        if (reponse.state === "FAILURE") {
          setErreur((reponse as { error: string }).error);
          setEtat("echec");
          return;
        }

        setStatut(
          (reponse as { status?: string }).status ?? `État : ${reponse.state}`,
        );
        minuteur.current = window.setTimeout(
          () => sonder(id),
          INTERVALLE_POLL_MS,
        );
      } catch (e) {
        if (!actif.current) return;
        setErreur(messageErreur(e));
        setEtat("echec");
      }
    },
    [],
  );

  const lancer = useCallback(
    async (file: File) => {
      stopper();
      setEtat("envoi");
      setErreur(null);
      setResultat(null);
      setStatut(null);
      setTaskId(null);

      try {
        const { task_id, message } = await scannerFacturePublic(file);
        if (!actif.current) return;
        setTaskId(task_id);
        setStatut(message);
        setEtat("analyse");
        await sonder(task_id);
      } catch (e) {
        if (!actif.current) return;
        setErreur(messageErreur(e));
        setEtat("echec");
      }
    },
    [sonder, stopper],
  );

  const reinitialiser = useCallback(() => {
    stopper();
    setEtat("inactif");
    setTaskId(null);
    setStatut(null);
    setResultat(null);
    setErreur(null);
  }, [stopper]);

  return { etat, taskId, statut, resultat, erreur, lancer, reinitialiser };
}