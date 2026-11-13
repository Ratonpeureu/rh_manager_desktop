import React, { useState } from "react";
import {
  calculerIrTrimf,
  getSituationsFamiliales,
  type IrTrimfBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { useChampOptions } from "./useChampOptions";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { OptionSelect } from "./ui/OptionSelect";
import { SectionChamps } from "./ui/SectionChamps";
import { tt } from '@/i18n/translate';

export function CalculateurIrTrimf() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<IrTrimfBody>(calculerIrTrimf);

  const situations = useChampOptions(getSituationsFamiliales, []);
  const [situation, setSituation] = useState("");
  const [salaire, setSalaire] = useState(150000);
  const [cotisations, setCotisations] = useState(0);
  const [enfants, setEnfants] = useState(0);
  const [enfantsHandicapes, setEnfantsHandicapes] = useState(0);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        salaire_brut_mensuel_fcfa: salaire,
        cotisations_sociales_salariales_mensuelles_fcfa: cotisations,
        situation_familiale: situation,
        nombre_enfants: enfants,
        nombre_enfants_handicapes: enfantsHandicapes
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      pretAEnvoyer={!!situation}
      libelleAction="Calculer l'impôt">
      
      <SectionChamps titre="Base imposable">
        <NumberSlider
          label={tt("Salaire brut mensuel")}
          value={salaire}
          onChange={setSalaire}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA" />
        
        <NumberSlider
          label={tt("Cotisations sociales salariales mensuelles")}
          value={cotisations}
          onChange={setCotisations}
          min={0}
          max={1000000}
          step={1000}
          unite="FCFA" />
        
      </SectionChamps>

      <SectionChamps titre="Situation du foyer">
        <OptionSelect
          label={tt("Situation familiale")}
          value={situation}
          onChange={setSituation}
          options={situations.options}
          chargement={situations.chargement}
          erreur={situations.erreur}
          required />
        
        <NumberSlider
          label={tt("Enfants")}
          value={enfants}
          onChange={setEnfants}
          min={0}
          max={12}
          step={1} />
        
        <NumberSlider
          label={tt("Enfants handicapés")}
          value={enfantsHandicapes}
          onChange={setEnfantsHandicapes}
          min={0}
          max={12}
          step={1} />
        
      </SectionChamps>
    </CalculateurShell>);

}