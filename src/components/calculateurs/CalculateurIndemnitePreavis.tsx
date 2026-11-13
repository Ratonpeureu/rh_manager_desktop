import React, { useState } from "react";
import {
  calculerIndemnitePreavis,
  getCategoriesPreavis,
  type IndemnitePreavisBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { useChampOptions } from "./useChampOptions";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { OptionSelect } from "./ui/OptionSelect";
import { SectionChamps } from "./ui/SectionChamps";
import { tt } from '@/i18n/translate';

export function CalculateurIndemnitePreavis() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<IndemnitePreavisBody>(calculerIndemnitePreavis);

  const categories = useChampOptions(getCategoriesPreavis, []);
  const [categorie, setCategorie] = useState("");
  const [salaire, setSalaire] = useState(150000);
  const [joursEffectues, setJoursEffectues] = useState(0);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        categorie,
        salaire_mensuel_fcfa: salaire,
        jours_effectues: joursEffectues
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      pretAEnvoyer={!!categorie}
      libelleAction="Calculer l'indemnité">
      
      <SectionChamps titre="Catégorie du salarié">
        <OptionSelect
          label={tt("Catégorie de préavis")}
          value={categorie}
          onChange={setCategorie}
          options={categories.options}
          chargement={categories.chargement}
          erreur={categories.erreur}
          required />
        
      </SectionChamps>

      <SectionChamps titre="Préavis">
        <NumberSlider
          label={tt("Salaire mensuel")}
          value={salaire}
          onChange={setSalaire}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA" />
        
        <NumberSlider
          label={tt("Jours de préavis déjà effectués")}
          value={joursEffectues}
          onChange={setJoursEffectues}
          min={0}
          max={90}
          step={1}
          unite="j" />
        
      </SectionChamps>
    </CalculateurShell>);

}