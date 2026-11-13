import React, { useState } from "react";
import {
  calculerIndemniteAccidentTravail,
  getTypesIndemniteAt,
  type IndemniteAccidentTravailBody } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { useChampOptions } from "./useChampOptions";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { OptionSelect } from "./ui/OptionSelect";
import { SectionChamps } from "./ui/SectionChamps";
import { ToggleField } from "./ui/ToggleField";
import { tt } from '@/i18n/translate';

export function CalculateurIndemniteAccidentTravail() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<IndemniteAccidentTravailBody>(calculerIndemniteAccidentTravail);

  const types = useChampOptions(getTypesIndemniteAt, []);
  const [type, setType] = useState("");

  // Incapacité temporaire
  const [salaireJournalier, setSalaireJournalier] = useState(0);
  const [joursArret, setJoursArret] = useState(0);
  // Incapacité permanente / décès
  const [salaireAnnuel, setSalaireAnnuel] = useState(0);
  const [tauxIncapacite, setTauxIncapacite] = useState(0);
  const [tiercePersonne, setTiercePersonne] = useState(false);
  // Décès
  const [nbEnfants, setNbEnfants] = useState(0);
  const [nbAscendants, setNbAscendants] = useState(0);
  const [remariage, setRemariage] = useState(false);

  const envoyer = () => {
    const body: IndemniteAccidentTravailBody = { type };
    if (type === "incapacite_temporaire") {
      body.salaire_journalier_fcfa = salaireJournalier;
      body.jours_arret = joursArret;
    }
    if (type === "incapacite_permanente") {
      body.salaire_annuel_reference_fcfa = salaireAnnuel;
      body.taux_incapacite_pct = tauxIncapacite;
      body.assistance_tierce_personne = tiercePersonne;
    }
    if (type === "deces") {
      body.salaire_annuel_reference_fcfa = salaireAnnuel;
      body.nombre_enfants = nbEnfants;
      // Lus par le service pour le type "deces".
      body.nombre_ascendants_charge = nbAscendants;
      body.remariage_conjoint_avec_enfants_charge = remariage;
    }
    lancer(body);
  };

  return (
    <CalculateurShell
      onSubmit={envoyer}
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      pretAEnvoyer={!!type}
      libelleAction="Calculer la prestation">
      
      <SectionChamps titre="Type de prestation">
        <OptionSelect
          label={tt("Type d'indemnité AT/MP")}
          value={type}
          onChange={setType}
          options={types.options}
          chargement={types.chargement}
          erreur={types.erreur}
          required />
        
      </SectionChamps>

      {type === "incapacite_temporaire" &&
      <SectionChamps titre="Incapacité temporaire">
          <NumberSlider
          label={tt("Salaire journalier")}
          value={salaireJournalier}
          onChange={setSalaireJournalier}
          min={0}
          max={200000}
          step={500}
          unite="FCFA"
          aide="Le plafond journalier est appliqué." />
        
          <NumberSlider
          label={tt("Jours d'arrêt")}
          value={joursArret}
          onChange={setJoursArret}
          min={0}
          max={365}
          step={1}
          unite="j" />
        
        </SectionChamps>
      }

      {type === "incapacite_permanente" &&
      <SectionChamps titre="Incapacité permanente">
          <NumberSlider
          label={tt("Salaire annuel de référence")}
          value={salaireAnnuel}
          onChange={setSalaireAnnuel}
          min={0}
          max={40000000}
          step={50000}
          unite="FCFA" />
        
          <NumberSlider
          label={tt("Taux d'incapacité")}
          value={tauxIncapacite}
          onChange={setTauxIncapacite}
          min={0}
          max={100}
          step={1}
          unite="%" />
        
          <ToggleField
          label={tt("Assistance d'une tierce personne")}
          checked={tiercePersonne}
          onChange={setTiercePersonne} />
        
        </SectionChamps>
      }

      {type === "deces" &&
      <SectionChamps titre="Rente aux ayants droit">
          <NumberSlider
          label={tt("Salaire annuel de référence")}
          value={salaireAnnuel}
          onChange={setSalaireAnnuel}
          min={0}
          max={40000000}
          step={50000}
          unite="FCFA" />
        
          <NumberSlider
          label={tt("Enfants")}
          value={nbEnfants}
          onChange={setNbEnfants}
          min={0}
          max={12}
          step={1} />
        
          <NumberSlider
          label={tt("Ascendants à charge")}
          value={nbAscendants}
          onChange={setNbAscendants}
          min={0}
          max={8}
          step={1} />
        
          <ToggleField
          label={tt("Remariage du conjoint avec enfants à charge")}
          checked={remariage}
          onChange={setRemariage} />
        
        </SectionChamps>
      }
    </CalculateurShell>);

}