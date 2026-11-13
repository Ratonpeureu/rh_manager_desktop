import React, { useState } from "react";
import {
  calculerIndemniteDeplacement,
  getCategoriesDeplacement,
  getFormulesDeplacement,
  type IndemniteDeplacementBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { useChampOptions } from "./useChampOptions";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { OptionSelect } from "./ui/OptionSelect";
import { SectionChamps } from "./ui/SectionChamps";
import { tt } from '@/i18n/translate';

export function CalculateurIndemniteDeplacement() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<IndemniteDeplacementBody>(calculerIndemniteDeplacement);

  const categories = useChampOptions(getCategoriesDeplacement, []);
  const formules = useChampOptions(getFormulesDeplacement, []);
  const [categorie, setCategorie] = useState("");
  const [formule, setFormule] = useState("");
  const [tauxHoraire, setTauxHoraire] = useState(0);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        categorie,
        formule,
        taux_horaire_base_fcfa: tauxHoraire
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      pretAEnvoyer={!!categorie && !!formule}
      libelleAction="Calculer l'indemnité">
      
      <SectionChamps titre="Situation de déplacement">
        <OptionSelect
          label={tt("Catégorie du salarié")}
          value={categorie}
          onChange={setCategorie}
          options={categories.options}
          chargement={categories.chargement}
          erreur={categories.erreur}
          required />
        
        <OptionSelect
          label={tt("Formule")}
          value={formule}
          onChange={setFormule}
          options={formules.options}
          chargement={formules.chargement}
          erreur={formules.erreur}
          required />
        
      </SectionChamps>

      <SectionChamps titre="Base horaire">
        <NumberSlider
          label={tt("Taux horaire de base")}
          value={tauxHoraire}
          onChange={setTauxHoraire}
          min={0}
          max={20000}
          step={50}
          unite="FCFA" />
        
      </SectionChamps>
    </CalculateurShell>);

}