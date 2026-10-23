// hooks/useChampOptions.ts
import { useEffect, useState } from "react";
import type { ChampBrut, ChampOption } from "@/lib/calculator_api";

/**
 * Les endpoints /champs/* qui renvoient { id, label } sont utilisés tels quels.
 * Pour les endpoints issus de baremes_service (secteurs / classes), la forme
 * exacte n'est pas contractualisée : on lit les clés présentes sans en imposer.
 */
export function versOption(brut: ChampBrut | string | number): ChampOption {
  if (brut !== null && typeof brut === "object") {
    const id =
      brut.id ??
      brut.secteur_id ??
      brut.value ??
      brut.cle ??
      brut.code ??
      brut.classe_libelle ??
      brut.libelle ??
      brut.label ??
      brut.nom;
    const label =
      brut.label ?? brut.libelle ?? brut.nom ?? brut.classe_libelle ?? id;
    return { id: String(id), label: String(label) };
  }
  return { id: String(brut), label: String(brut) };
}

interface EtatOptions {
  options: ChampOption[];
  brut: ChampBrut[];
  chargement: boolean;
  erreur: string | null;
}

/**
 * Charge une liste d'options depuis le backend. `actif=false` laisse la liste
 * vide (utile pour les selects en cascade tant que le parent n'est pas choisi).
 */
export function useChampOptions(
  charger: () => Promise<ChampBrut[]>,
  deps: unknown[] = [],
  actif = true,
): EtatOptions {
  const [etat, setEtat] = useState<EtatOptions>({
    options: [],
    brut: [],
    chargement: actif,
    erreur: null,
  });

  useEffect(() => {
    if (!actif) {
      setEtat({ options: [], brut: [], chargement: false, erreur: null });
      return;
    }
    let annule = false;
    setEtat({ options: [], brut: [], chargement: true, erreur: null });
    charger()
      .then((data) => {
        if (annule) return;
        const liste = Array.isArray(data) ? data : [];
        setEtat({
          options: liste.map(versOption),
          brut: liste,
          chargement: false,
          erreur: null,
        });
      })
      .catch((e: any) => {
        if (annule) return;
        setEtat({
          options: [],
          brut: [],
          chargement: false,
          erreur: e?.message || "Chargement impossible",
        });
      });
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif, ...deps]);

  return etat;
}
