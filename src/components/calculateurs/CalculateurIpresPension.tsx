import React, { useState } from "react";
import {
  calculerSimulationPension,
  type SimulationPensionBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { SectionChamps } from "./ui/SectionChamps";
import { ToggleField } from "./ui/ToggleField";
import { tt } from '@/i18n/translate';

export function CalculateurIpresPension() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<SimulationPensionBody>(calculerSimulationPension);

  const [pointsGeneral, setPointsGeneral] = useState(0);
  const [pointsCadre, setPointsCadre] = useState(0);
  const [age, setAge] = useState(60);
  const [anciennete, setAnciennete] = useState(0);
  const [enfants, setEnfants] = useState(0);
  const [anticipation, setAnticipation] = useState(0);
  const [penible, setPenible] = useState(false);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        nombre_points_regime_general: pointsGeneral,
        nombre_points_regime_cadre: pointsCadre,
        age_actuel_annees: age,
        anciennete_cotisation_annees: anciennete,
        nombre_enfants_charge: enfants,
        anticipation_trimestres: anticipation,
        travail_penible: penible
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      libelleAction="Simuler la pension">
      
      <SectionChamps titre="Points acquis">
        <NumberSlider
          label={tt("Points régime général")}
          value={pointsGeneral}
          onChange={setPointsGeneral}
          min={0}
          max={20000}
          step={10}
          unite="pts" />
        
        <NumberSlider
          label={tt("Points régime cadre")}
          value={pointsCadre}
          onChange={setPointsCadre}
          min={0}
          max={20000}
          step={10}
          unite="pts" />
        
      </SectionChamps>

      <SectionChamps titre="Carrière">
        <NumberSlider
          label={tt("Âge actuel")}
          value={age}
          onChange={setAge}
          min={0}
          max={80}
          step={1}
          unite="ans" />
        
        <NumberSlider
          label={tt("Ancienneté de cotisation")}
          value={anciennete}
          onChange={setAnciennete}
          min={0}
          max={50}
          step={0.5}
          unite="ans" />
        
        <ToggleField
          label={tt("Travail pénible")}
          checked={penible}
          onChange={setPenible}
          aide="Application de l'âge légal spécifique." />
        
      </SectionChamps>

      <SectionChamps titre="Majorations et anticipation">
        <NumberSlider
          label={tt("Enfants à charge")}
          value={enfants}
          onChange={setEnfants}
          min={0}
          max={12}
          step={1} />
        
        <NumberSlider
          label={tt("Trimestres d'anticipation")}
          value={anticipation}
          onChange={setAnticipation}
          min={0}
          max={40}
          step={1}
          unite="trim." />
        
      </SectionChamps>
    </CalculateurShell>);

}