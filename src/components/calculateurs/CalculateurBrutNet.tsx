import React, { useEffect, useState } from "react";
import {
  calculerBrutNet,
  getClassesPourSecteur,
  getFourchettesTaux,
  getSecteurs,
  getSituationsFamiliales,
  getTauxRisqueAtMp,
  type BrutNetBody,
  type FourchettesTaux } from
"@/lib/calculator_api";
import { useCalcul } from "./useCalcul";
import { useChampOptions } from "./useChampOptions";
import { CalculateurShell } from "./ui/CalculateurShell";
import { NumberSlider } from "./ui/NumberSlider";
import { OptionSelect } from "./ui/OptionSelect";
import { SectionChamps } from "./ui/SectionChamps";
import { ToggleField } from "./ui/ToggleField";
import { tt } from '@/i18n/translate';

export function CalculateurBrutNet() {
  const { resultat, chargement, erreur, lancer, reinitialiser } =
  useCalcul<BrutNetBody>(calculerBrutNet);

  // ── Champs dynamiques ──
  const secteurs = useChampOptions(getSecteurs, []);
  const [secteurId, setSecteurId] = useState("");
  const classes = useChampOptions(
    () => getClassesPourSecteur(secteurId),
    [secteurId],
    !!secteurId
  );
  const [classeLibelle, setClasseLibelle] = useState("");
  const risques = useChampOptions(getTauxRisqueAtMp, []);
  const [tauxRisque, setTauxRisque] = useState("");
  const situations = useChampOptions(getSituationsFamiliales, []);
  const [situation, setSituation] = useState("");

  const [fourchettes, setFourchettes] = useState<FourchettesTaux | null>(null);
  const [erreurFourchettes, setErreurFourchettes] = useState<string | null>(
    null
  );

  useEffect(() => {
    let annule = false;
    getFourchettesTaux().
    then((f) => {
      if (annule) return;
      setFourchettes(f);
      setTauxAmoEmployeurPct(f.amo_employeur.min * 100);
      setTauxAmoSalariePct(f.amo_salarie.min * 100);
      setTauxCssConvPct(f.css_conventionnelle_salarie.min * 100);
      setTauxIpmEmployeurPct(f.ipm_mutuelle_employeur.min * 100);
      setTauxIpmSalariePct(f.ipm_mutuelle_salarie.min * 100);
    }).
    catch((e: any) => {
      if (!annule) setErreurFourchettes(e?.message || "Fourchettes indisponibles");
    });
    return () => {
      annule = true;
    };
  }, []);

  useEffect(() => {
    setClasseLibelle("");
  }, [secteurId]);

  useEffect(() => {
    if (!tauxRisque && risques.options.length > 0) {
      setTauxRisque(risques.options[0].id);
    }
  }, [risques.options, tauxRisque]);

  // ── Rémunération ──
  const [salaireManuel, setSalaireManuel] = useState(true);
  const [salaireBase, setSalaireBase] = useState(150000);
  const [estCadre, setEstCadre] = useState(false);
  const [anciennete, setAnciennete] = useState(0);
  const [primes, setPrimes] = useState(0);
  const [avantages, setAvantages] = useState(0);

  // ── Heures supplémentaires ──
  const [tauxHoraire, setTauxHoraire] = useState(0);
  const [hs8, setHs8] = useState(0);
  const [hsAuDela, setHsAuDela] = useState(0);
  const [hsNuit, setHsNuit] = useState(0);
  const [hsFerieJour, setHsFerieJour] = useState(0);
  const [hsFerieNuit, setHsFerieNuit] = useState(0);

  // ── Taux variables ──
  const [tauxAmoEmployeurPct, setTauxAmoEmployeurPct] = useState(2);
  const [tauxAmoSalariePct, setTauxAmoSalariePct] = useState(2);
  const [cssConvActive, setCssConvActive] = useState(false);
  const [tauxCssConvPct, setTauxCssConvPct] = useState(0);
  const [ipmActive, setIpmActive] = useState(false);
  const [tauxIpmEmployeurPct, setTauxIpmEmployeurPct] = useState(3);
  const [tauxIpmSalariePct, setTauxIpmSalariePct] = useState(3);

  // ── Impôt ──
  const [calculerImpot, setCalculerImpot] = useState(false);
  const [nbEnfants, setNbEnfants] = useState(0);
  const [nbEnfantsHandicapes, setNbEnfantsHandicapes] = useState(0);

  const pctVersTaux = (p: number) => p / 100;

  const envoyer = () => {
    const body: BrutNetBody = {
      salaire_base_mensuel_fcfa:
      salaireManuel || !(secteurId && classeLibelle) ? salaireBase : null,
      secteur_id: secteurId || null,
      classe_libelle: classeLibelle || null,
      est_cadre: estCadre,
      anciennete_annees: anciennete,
      heures_sup_premieres_8h: hs8,
      heures_sup_au_dela_8h: hsAuDela,
      heures_sup_nuit: hsNuit,
      heures_sup_repos_ferie_jour: hsFerieJour,
      heures_sup_repos_ferie_nuit: hsFerieNuit,
      taux_horaire_reel_fcfa: tauxHoraire > 0 ? tauxHoraire : null,
      taux_risque_at_mp: tauxRisque,
      primes_imposables_fcfa: primes,
      avantages_non_soumis_fcfa: avantages,
      taux_amo_employeur: pctVersTaux(tauxAmoEmployeurPct),
      taux_amo_salarie: pctVersTaux(tauxAmoSalariePct),
      css_conventionnelle_active: cssConvActive,
      taux_css_conventionnelle_salarie: cssConvActive ?
      pctVersTaux(tauxCssConvPct) :
      null,
      ipm_mutuelle_active: ipmActive,
      taux_ipm_mutuelle_employeur: ipmActive ?
      pctVersTaux(tauxIpmEmployeurPct) :
      null,
      taux_ipm_mutuelle_salarie: ipmActive ?
      pctVersTaux(tauxIpmSalariePct) :
      null,
      calculer_impot: calculerImpot,
      situation_familiale: calculerImpot ? situation : null,
      nombre_enfants: nbEnfants,
      nombre_enfants_handicapes: nbEnfantsHandicapes
    };
    lancer(body);
  };

  const pret = !!fourchettes && !!tauxRisque && (!calculerImpot || !!situation);


  return (
    <CalculateurShell
      onSubmit={envoyer}
      chargement={chargement}
      erreur={erreur}
      resultat={resultat}
      onReset={reinitialiser}
      pretAEnvoyer={pret}
      libelleAction="Calculer le net">
      
      <SectionChamps titre="Poste et barème">
        <OptionSelect
          label={tt("Secteur de branche")}
          value={secteurId}
          onChange={setSecteurId}
          options={secteurs.options}
          chargement={secteurs.chargement}
          erreur={secteurs.erreur}
          placeholder={tt("Aucun (salaire saisi)")}
          aide="Renseigné : le salaire minimum catégoriel et le taux horaire viennent du barème." />
        
        <OptionSelect
          label={tt("Classe / catégorie")}
          value={classeLibelle}
          onChange={setClasseLibelle}
          options={classes.options}
          chargement={classes.chargement}
          erreur={classes.erreur}
          placeholder={secteurId ? tt("Sélectionner") : tt("Choisir un secteur")}
          disabled={!secteurId} />
        
        <ToggleField
          label={tt("Saisir le salaire de base manuellement")}
          checked={salaireManuel}
          onChange={setSalaireManuel}
          aide="Désactivé avec un secteur et une classe : applique le salaire du barème." />
        
        <NumberSlider
          label={tt("Salaire de base mensuel")}
          value={salaireBase}
          onChange={setSalaireBase}
          min={0}
          max={3000000}
          step={5000}
          unite="FCFA"
          disabled={!salaireManuel && !!secteurId && !!classeLibelle} />
        
        <ToggleField
          label={tt("Statut cadre")}
          checked={estCadre}
          onChange={setEstCadre}
          aide="Ajoute le régime complémentaire cadres IPRES." />
        
        <NumberSlider
          label={tt("Ancienneté")}
          value={anciennete}
          onChange={setAnciennete}
          min={0}
          max={45}
          step={0.5}
          unite="ans" />
        
      </SectionChamps>

      <SectionChamps titre="Compléments de rémunération">
        <NumberSlider
          label={tt("Primes imposables")}
          value={primes}
          onChange={setPrimes}
          min={0}
          max={1000000}
          step={5000}
          unite="FCFA" />
        
        <NumberSlider
          label={tt("Avantages non soumis")}
          value={avantages}
          onChange={setAvantages}
          min={0}
          max={1000000}
          step={5000}
          unite="FCFA" />
        
      </SectionChamps>

      <SectionChamps titre="Heures supplémentaires" repliable ouvertParDefaut={false}>
        <NumberSlider
          label={tt("Taux horaire réel")}
          value={tauxHoraire}
          onChange={setTauxHoraire}
          min={0}
          max={20000}
          step={50}
          unite="FCFA"
          aide="Requis dès qu'une heure supplémentaire est saisie, sauf si le barème le fournit." />
        
        <NumberSlider
          label={tt("8 premières heures")}
          value={hs8}
          onChange={setHs8}
          min={0}
          max={100}
          step={1}
          unite="h" />
        
        <NumberSlider
          label={tt("Au-delà de 8 heures")}
          value={hsAuDela}
          onChange={setHsAuDela}
          min={0}
          max={100}
          step={1}
          unite="h" />
        
        <NumberSlider
          label={tt("Heures de nuit")}
          value={hsNuit}
          onChange={setHsNuit}
          min={0}
          max={100}
          step={1}
          unite="h" />
        
        <NumberSlider
          label={tt("Repos / férié — jour")}
          value={hsFerieJour}
          onChange={setHsFerieJour}
          min={0}
          max={100}
          step={1}
          unite="h" />
        
        <NumberSlider
          label={tt("Repos / férié — nuit")}
          value={hsFerieNuit}
          onChange={setHsFerieNuit}
          min={0}
          max={100}
          step={1}
          unite="h" />
        
      </SectionChamps>

      <SectionChamps titre="Cotisations et taux variables">
        <OptionSelect
          label={tt("Taux de risque AT/MP")}
          value={tauxRisque}
          onChange={setTauxRisque}
          options={risques.options}
          chargement={risques.chargement}
          erreur={risques.erreur}
          required />
        
        <NumberSlider
          label={tt("Taux AMO — part employeur")}
          value={tauxAmoEmployeurPct}
          onChange={setTauxAmoEmployeurPct}
          min={(fourchettes?.amo_employeur.min ?? 0) * 100}
          max={(fourchettes?.amo_employeur.max ?? 0) * 100}
          step={0.1}
          unite="%"
          disabled={!fourchettes}
          aide={erreurFourchettes ?? "Fourchette imposée par le configurateur."} />
        
        <NumberSlider
          label={tt("Taux AMO — part salariale")}
          value={tauxAmoSalariePct}
          onChange={setTauxAmoSalariePct}
          min={(fourchettes?.amo_salarie.min ?? 0) * 100}
          max={(fourchettes?.amo_salarie.max ?? 0) * 100}
          step={0.1}
          unite="%"
          disabled={!fourchettes} />
        
        <ToggleField
          label={tt("CSS conventionnelle")}
          checked={cssConvActive}
          onChange={setCssConvActive} />
        
        {cssConvActive &&
        <NumberSlider
          label={tt("Taux CSS conventionnelle — part salariale")}
          value={tauxCssConvPct}
          onChange={setTauxCssConvPct}
          min={(fourchettes?.css_conventionnelle_salarie.min ?? 0) * 100}
          max={(fourchettes?.css_conventionnelle_salarie.max ?? 0) * 100}
          step={0.05}
          unite="%"
          disabled={!fourchettes} />

        }
        <ToggleField
          label={tt("IPM mutuelle d'entreprise")}
          checked={ipmActive}
          onChange={setIpmActive}
          aide={
          fourchettes ?
          `Seuil d'effectif : ${fourchettes.ipm_mutuelle_seuil_effectif} salariés.` :
          undefined
          } />
        
        {ipmActive &&
        <>
            <NumberSlider
            label={tt("Taux IPM mutuelle — part employeur")}
            value={tauxIpmEmployeurPct}
            onChange={setTauxIpmEmployeurPct}
            min={(fourchettes?.ipm_mutuelle_employeur.min ?? 0) * 100}
            max={(fourchettes?.ipm_mutuelle_employeur.max ?? 0) * 100}
            step={0.1}
            unite="%"
            disabled={!fourchettes} />
          
            <NumberSlider
            label={tt("Taux IPM mutuelle — part salariale")}
            value={tauxIpmSalariePct}
            onChange={setTauxIpmSalariePct}
            min={(fourchettes?.ipm_mutuelle_salarie.min ?? 0) * 100}
            max={(fourchettes?.ipm_mutuelle_salarie.max ?? 0) * 100}
            step={0.1}
            unite="%"
            disabled={!fourchettes} />
          
          </>
        }
      </SectionChamps>

      <SectionChamps titre="Impôts (IR / TRIMF)">
        <ToggleField
          label={tt("Inclure IR et TRIMF")}
          checked={calculerImpot}
          onChange={setCalculerImpot} />
        
        {calculerImpot &&
        <>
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
            value={nbEnfants}
            onChange={setNbEnfants}
            min={0}
            max={12}
            step={1} />
          
            <NumberSlider
            label={tt("Enfants handicapés")}
            value={nbEnfantsHandicapes}
            onChange={setNbEnfantsHandicapes}
            min={0}
            max={12}
            step={1} />
          
          </>
        }
      </SectionChamps>
    </CalculateurShell>);

}