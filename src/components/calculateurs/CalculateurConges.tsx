import React, { useState } from "react";
import { calculerConges, type CongesBody } from "@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { SectionChamps } from "./ui/SectionChamps";
import { ToggleField } from "./ui/ToggleField";
import { tt } from '@/i18n/translate';

export function CalculateurConges() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<CongesBody>(calculerConges);

  const [moisService, setMoisService] = useState(12);
  const [anciennete, setAnciennete] = useState(0);
  const [estFemme, setEstFemme] = useState(false);
  const [moins21, setMoins21] = useState(false);
  const [enfants, setEnfants] = useState(0);
  const [loge24h, setLoge24h] = useState(false);
  const [etranger, setEtranger] = useState(false);
  const [sommes, setSommes] = useState(0);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        mois_service_effectif: moisService,
        anciennete_annees: anciennete,
        est_femme: estFemme,
        age_moins_21_ans: moins21,
        nombre_enfants_charge: enfants,
        loge_garde_presence_24h: loge24h,
        etranger_recrute_senegal: etranger,
        sommes_percues_periode_reference_fcfa: sommes
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      libelleAction="Calculer les congés">
      
      <SectionChamps titre="Période de référence">
        <NumberSlider
          label={tt("Mois de service effectif")}
          value={moisService}
          onChange={setMoisService}
          min={0}
          max={60}
          step={0.5}
          unite="mois" />
        
        <NumberSlider
          label={tt("Ancienneté")}
          value={anciennete}
          onChange={setAnciennete}
          min={0}
          max={45}
          step={0.5}
          unite="ans" />
        
        <NumberSlider
          label={tt("Sommes perçues sur la période de référence")}
          value={sommes}
          onChange={setSommes}
          min={0}
          max={30000000}
          step={50000}
          unite="FCFA"
          aide="Sert au calcul de l'allocation de congé." />
        
      </SectionChamps>

      <SectionChamps titre="Majorations">
        <ToggleField
          label={tt("Travailleuse")}
          checked={estFemme}
          onChange={setEstFemme} />
        
        {estFemme &&
        <>
            <ToggleField
            label={tt("Moins de 21 ans")}
            checked={moins21}
            onChange={setMoins21} />
          
            <NumberSlider
            label={tt("Enfants à charge")}
            value={enfants}
            onChange={setEnfants}
            min={0}
            max={12}
            step={1} />
          
          </>
        }
        <ToggleField
          label={tt("Logé, gardien, présence continue 24 h")}
          checked={loge24h}
          onChange={setLoge24h} />
        
        <ToggleField
          label={tt("Étranger recruté au Sénégal")}
          checked={etranger}
          onChange={setEtranger}
          aide="Change la base d'acquisition appliquée ." />
        
      </SectionChamps>
    </CalculateurShell>);

}