import React, { useState } from "react";
import {
  calculerIndemniteDeces,
  type IndemniteDecesBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { SectionChamps } from "./ui/SectionChamps";
import { tt } from '@/i18n/translate';

export function CalculateurIndemniteDeces() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<IndemniteDecesBody>(calculerIndemniteDeces);

  const [anciennete, setAnciennete] = useState(1);
  const [salaireMoyen, setSalaireMoyen] = useState(150000);
  const [salaireCategoriel, setSalaireCategoriel] = useState(0);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        anciennete_annees: anciennete,
        salaire_global_moyen_12_mois_fcfa: salaireMoyen,
        salaire_minimum_categoriel_fcfa: salaireCategoriel
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      libelleAction="Calculer l'indemnité">
      
      <SectionChamps titre="Ancienneté du travailleur">
        <NumberSlider
          label={tt("Ancienneté")}
          value={anciennete}
          onChange={setAnciennete}
          min={0}
          max={45}
          step={0.5}
          unite="ans"
          aide="La condition d'ancienneté minimum est vérifiée ." />
        
      </SectionChamps>

      <SectionChamps titre="Bases de calcul">
        <NumberSlider
          label={tt("Salaire global moyen des 12 derniers mois")}
          value={salaireMoyen}
          onChange={setSalaireMoyen}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA" />
        
        <NumberSlider
          label={tt("Salaire minimum catégoriel")}
          value={salaireCategoriel}
          onChange={setSalaireCategoriel}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA"
          aide="Sert au calcul des frais funéraires minimum." />
        
      </SectionChamps>
    </CalculateurShell>);

}