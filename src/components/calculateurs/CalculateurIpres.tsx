import React, { useState } from "react";
import { calculerIpresCotisation, type IpresCotisationBody } from "@/lib/calculator_api";

import { useCalcul } from "./useCalcul";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { SectionChamps } from "./ui/SectionChamps";
import { ToggleField } from "./ui/ToggleField";
import { tt } from '@/i18n/translate';

export function CalculateurIpres() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
    useCalcul<IpresCotisationBody>(calculerIpresCotisation);

  const [salaire, setSalaire] = useState(150000);
  const [estCadre, setEstCadre] = useState(false);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        salaire_brut_mensuel_fcfa: salaire,
        est_cadre: estCadre
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      libelleAction="Calculer la cotisation">
      
      <SectionChamps titre="Assiette de cotisation">
        <NumberSlider
          label={tt("Salaire brut mensuel")}
          value={salaire}
          onChange={setSalaire}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA" />
        
        <ToggleField
          label={tt("Statut cadre")}
          checked={estCadre}
          onChange={setEstCadre}
          aide="Ajoute le régime complémentaire cadres à la réponse." />
        
      </SectionChamps>
    </CalculateurShell>);

}