import React, { useState } from "react";
import {
  calculerIndemniteLicenciement,
  type IndemniteLicenciementBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { SectionChamps } from "./ui/SectionChamps";
import { ToggleField } from "./ui/ToggleField";
import { tt } from '@/i18n/translate';

export function CalculateurIndemniteLicenciement() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<IndemniteLicenciementBody>(calculerIndemniteLicenciement);

  const [salaireMoyen, setSalaireMoyen] = useState(150000);
  const [anciennete, setAnciennete] = useState(1);
  const [fauteLourde, setFauteLourde] = useState(false);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        salaire_global_moyen_12_mois_fcfa: salaireMoyen,
        anciennete_annees: anciennete,
        faute_lourde: fauteLourde
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      libelleAction="Calculer l'indemnité">
      
      <SectionChamps titre="Base de calcul">
        <NumberSlider
          label={tt("Salaire global moyen des 12 derniers mois")}
          value={salaireMoyen}
          onChange={setSalaireMoyen}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA" />
        
        <NumberSlider
          label={tt("Ancienneté")}
          value={anciennete}
          onChange={setAnciennete}
          min={0}
          max={45}
          step={0.5}
          unite="ans" />
        
      </SectionChamps>

      <SectionChamps titre="Motif de rupture">
        <ToggleField
          label={tt("Faute lourde")}
          checked={fauteLourde}
          onChange={setFauteLourde} />
        
      </SectionChamps>
    </CalculateurShell>);

}