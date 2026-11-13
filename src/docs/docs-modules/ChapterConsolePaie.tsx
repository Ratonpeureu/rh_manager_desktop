import React from 'react';
import { Wallet, SlidersHorizontal, PiggyBank, FileText } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  TabsOverview,
  DocSection,
  FieldTable,
  ActionTable,
  EnumList,
  KpiDoc,
  Procedure,
  Messages } from
'./DocBlocks';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 32 — CONSOLE PAIE (Configuration · Masse · Éléments)
   Complète les chapitres 03, 10 et 11 côté interface.
   ════════════════════════════════════════════════════════════════ */
export function Chapter32ConsolePaie() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-32">
        <SectionTitle
          step="32"
          eyebrow={tt("Module paie · Interface")}
          title={tt("La console paie, onglet par onglet")}
          description={tt("Le mode d'emploi écran par écran des trois onglets de la console paie. Les principes (taux légaux, masse salariale, éléments manuels) sont expliqués aux chapitres 03, 10 et 11 ; ici, vous trouvez chaque champ et chaque bouton.")}
          Icon={Wallet}
          gradient={GRAD.gold} />
        

        <WhereToFind path={['Paie', 'Console paie']} route="/app/paie" />

        <TabsOverview
          tabs={[
          { name: 'Configuration', Icon: SlidersHorizontal, desc: tt("Régime par défaut, IPRES, CSS, barèmes TRIMF et IR, heures et majorations.") },
          { name: 'Masse salariale', Icon: PiggyBank, desc: tt("Vue agrégée en lecture seule d’une période.") },
          { name: 'Éléments manuels', Icon: FileText, desc: tt("Avances, acomptes, rappels et retenues ponctuels par employé.") }]
          } />
        

        <DocSection letter="1" Icon={SlidersHorizontal} eyebrow={tt("Onglet Configuration")} title={tt("Les blocs A à F")} gradient={GRAD.violet} intro={<>{tt("Un bouton")}{" "}<Ui>{tt("Enregistrer la configuration")}</Ui>{" "}{tt("en haut et en bas de page enregistre tous les blocs.")}</>}>
          <FieldTable
            rows={[
            { field: 'A. Régime de paiement par défaut', type: 'Liste + Définir', detail: <>{tt("Régime appliqué quand l'employé n'a pas de régime spécifique. Bouton")}{" "}<Ui>{tt("Définir")}</Ui>{" "}{tt("(enregistrement immédiat).")}</> },
            { field: 'B. IPRES', type: 'Pourcentages + plafonds', detail: 'Tranche A et B : Salarié %, Patronal %, Plafond (FCFA).' },
            { field: 'C. CSS', type: 'Pourcentages + plafond', detail: 'Maladie (salarié, patronal, plafond), Patronal AT/PF %.' },
            { field: 'D. TRIMF — Barème mensuel', type: 'Tableau de tranches', detail: <>{tt("Colonnes De (FCFA), À (FCFA — vide = illimité), Taux %.")}{" "}<Ui>{tt("Ajouter une tranche")}</Ui>{tt(", corbeille pour supprimer une ligne.")}</> },
            { field: 'E. IR — Impôt mensuel', type: 'Tableau de tranches', detail: 'Même éditeur que le TRIMF.' },
            { field: 'F. Heures normales & majorations', type: 'Nombres', detail: 'Heures normales / semaine, Majoration HS niveau 1 (%), niveau 2 (%).' }]
            } />
          
        </DocSection>

        <DocSection letter="2" Icon={PiggyBank} eyebrow={tt("Onglet Masse salariale")} title={tt("Consulter une période")} gradient={GRAD.red}>
          <p className="text-[13px] text-ink-700">{tt("Saisissez la")}{" "}<strong>{tt("Période")}</strong>{" "}{tt("(AAAA-MM), cliquez")}{" "}<Ui>{tt("Actualiser")}</Ui>.</p>
          <KpiDoc
            items={[
            { label: tt("Brut total"), desc: tt("Somme des bruts.") },
            { label: tt("Net total versé"), desc: tt("Somme des nets.") },
            { label: tt("Cotis. patronales"), desc: tt("Part employeur.") },
            { label: tt("Coût employeur"), desc: tt("Indicateur principal mis en avant.") }]
            } />
          
          <EnumList
            title={tt("Détails & ventilations")}
            columns={3}
            items={[
            { label: tt("Compteurs"), desc: tt("Bulletins de la période, Employés concernés, Total cotisations sal., Total avances déduites.") },
            { label: tt("Composantes brutes"), desc: tt("Primes imposables, indemnités exonérées, brut total.") },
            { label: tt("Impôts retenus"), desc: tt("TRIMF, IR, cotisations salariales.") },
            { label: tt("Par catégorie de règle"), desc: tt("Répartition des montants.") },
            { label: tt("Par département"), desc: tt("Répartition par service.") },
            { label: tt("Statuts du workflow"), desc: <><Pill tone="success">{tt("payé")}</Pill> <Pill tone="accent">{tt("validé")}</Pill> <Pill tone="danger">{tt("rejeté")}</Pill></> }]
            } />
          
        </DocSection>

        <DocSection letter="3" Icon={FileText} eyebrow={tt("Onglet Éléments manuels")} title={tt("Avances & rappels")} gradient={GRAD.green}>
          <p className="text-[13px] text-ink-700">{tt("À gauche, recherchez l'employé (« Nom, prénom, matricule… », 50 résultats max). À droite, choisissez la")}{" "}<strong>{tt("Période")}</strong>{" "}{tt(": compteurs Ajouts (rappels), Retenues / avances, Solde net, et tableau Type · Libellé · Montant · Nature · Créé le.")}</p>
          <FieldTable
            title={tt("Fenêtre « Nouvel élément manuel »")}
            rows={[
            { field: 'Type', type: 'Liste', required: true, detail: 'Avance, Acompte, Rappel, Retenue exceptionnelle, Autre.' },
            { field: 'Libellé', type: 'Texte', required: true, detail: 'Ex. « Avance de janvier » (« Libellé obligatoire »).' },
            { field: 'Montant (FCFA)', type: 'Nombre > 0', required: true, detail: '« Montant invalide » sinon.' },
            { field: 'Est une retenue (déduit du net)', type: 'Case', detail: 'Cochez pour une avance/retenue.' },
            { field: 'Imposable', type: 'Case', detail: 'Pour un rappel soumis à l’impôt.' }]
            } />
          
          <ActionTable rows={[{ action: 'Ajouter un élément', effect: 'Grisé tant qu’aucun employé n’est sélectionné.' }, { action: 'Supprimer', effect: 'Après confirmation, si la période n’est pas verrouillée.', danger: true }]} />
        </DocSection>

        <Procedure
          title={tt("Exemple : accorder une avance de 50 000 FCFA")}
          steps={[
          <>{tt("Onglet")}{" "}<Ui>{tt("Éléments manuels")}</Ui>{tt(", recherchez l'employé, période du mois courant.")}</>,
          <><Ui>{tt("Ajouter un élément")}</Ui>{" "}{tt(": Type")}{" "}<strong>{tt("Avance")}</strong>{tt(", Libellé « Avance de mars », Montant 50000, cochez « Est une retenue ».")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Ajouter")}</Ui>.</>]
          }
          result="« Élément ajouté » ; la somme sera déduite du net au prochain calcul du bulletin." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Configuration enregistrée"), when: 'Blocs B à F sauvegardés.' },
          { tone: 'success', text: tt("Régime par défaut enregistré"), when: 'Bloc A.' },
          { tone: 'error', text: tt("Choisis un régime"), when: '« Définir » sans sélection.' },
          { tone: 'success', text: tt("Élément ajouté"), when: 'Aussi « Élément supprimé ».' }]
          } />
        

        <Callout variant="warning" title={tt("Modifier un barème en cours de mois")}>
          <p>{tt("Les nouveaux taux s'appliquent aux bulletins calculés après l'enregistrement. Recalculez les brouillons du mois si nécessaire ; les bulletins validés restent verrouillés.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}