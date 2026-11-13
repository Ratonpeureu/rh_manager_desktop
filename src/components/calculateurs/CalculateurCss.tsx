import React, { useEffect, useState } from "react";
import { useCalcul } from "./useCalcul";
import { useChampOptions } from "./useChampOptions";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { OptionSelect } from "./ui/OptionSelect";
import { SectionChamps } from "./ui/SectionChamps";
import { calculerCss, getModesCss, getTauxRisqueAtMp, type CssBody } from "@/lib/calculator_api";
import { tt } from '@/i18n/translate';

export function CalculateurCss() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<CssBody>(calculerCss);

  const risques = useChampOptions(getTauxRisqueAtMp, []);
  const [tauxRisque, setTauxRisque] = useState("");
  const [salaire, setSalaire] = useState(150000);
  const [enfants, setEnfants] = useState(0);
  
  const modes = useChampOptions(getModesCss, []);
  const [mode, setMode] = useState<"salarie" | "independant">("salarie");
  const [revenuAnnuel, setRevenuAnnuel] = useState(1800000);

  useEffect(() => {
    if (modes.options.length > 0 && !modes.options.some((o) => o.id === mode)) {
      setMode(modes.options[0].id as "salarie" | "independant");
    }
  }, [modes.options, mode]);

  const envoyer = () =>
    lancer(
      mode === "salarie"
        ? {
            mode,
            salaire_brut_mensuel_fcfa: salaire,
            taux_risque_at_mp: tauxRisque,
            nombre_enfants_prestations_familiales: enfants,
          }
        : {
            mode,
            revenu_annuel_fcfa: revenuAnnuel,
            nombre_enfants_prestations_familiales: enfants,
          },
    );

  useEffect(() => {
    if (!tauxRisque && risques.options.length > 0) {
      setTauxRisque(risques.options[0].id);
    }
  }, [risques.options, tauxRisque]);

  return (
    <CalculateurShell
      onSubmit={() =>
      lancer({
        salaire_brut_mensuel_fcfa: salaire,
        taux_risque_at_mp: tauxRisque,
        nombre_enfants_prestations_familiales: enfants
      })
      }
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      pretAEnvoyer={!!tauxRisque}
      libelleAction="Calculer les cotisations">
      
      <SectionChamps titre="Assiette employeur">
        <NumberSlider
          label={tt("Salaire brut mensuel")}
          value={salaire}
          onChange={setSalaire}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA" />
        
        <OptionSelect
          label={tt("Taux de risque AT/MP")}
          value={tauxRisque}
          onChange={setTauxRisque}
          options={risques.options}
          chargement={risques.chargement}
          erreur={risques.erreur}
          required />
        
      </SectionChamps>

      <SectionChamps titre="Prestations familiales">
        <NumberSlider
          label={tt("Enfants ouvrant droit")}
          value={enfants}
          onChange={setEnfants}
          min={0}
          max={12}
          step={1}
          aide="Le plafond du nombre d'enfants retenu est appliqué ." />
        
      </SectionChamps>
    </CalculateurShell>);

}