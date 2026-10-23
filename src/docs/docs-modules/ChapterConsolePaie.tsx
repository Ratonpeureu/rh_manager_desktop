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
          eyebrow="Module paie · Interface"
          title="La console paie, onglet par onglet"
          description="Le mode d'emploi écran par écran des trois onglets de la console paie. Les principes (taux légaux, masse salariale, éléments manuels) sont expliqués aux chapitres 03, 10 et 11 ; ici, vous trouvez chaque champ et chaque bouton."
          Icon={Wallet}
          gradient={GRAD.gold} />
        

        <WhereToFind path={['Paie', 'Console paie']} route="/app/paie" />

        <TabsOverview
          tabs={[
          { name: 'Configuration', Icon: SlidersHorizontal, desc: 'Régime par défaut, IPRES, CSS, barèmes TRIMF et IR, heures et majorations.' },
          { name: 'Masse salariale', Icon: PiggyBank, desc: 'Vue agrégée en lecture seule d’une période.' },
          { name: 'Éléments manuels', Icon: FileText, desc: 'Avances, acomptes, rappels et retenues ponctuels par employé.' }]
          } />
        

        <DocSection letter="1" Icon={SlidersHorizontal} eyebrow="Onglet Configuration" title="Les blocs A à F" gradient={GRAD.violet} intro={<>Un bouton <Ui>Enregistrer la configuration</Ui> en haut et en bas de page enregistre tous les blocs.</>}>
          <FieldTable
            rows={[
            { field: 'A. Régime de paiement par défaut', type: 'Liste + Définir', detail: <>Régime appliqué quand l'employé n'a pas de régime spécifique. Bouton <Ui>Définir</Ui> (enregistrement immédiat).</> },
            { field: 'B. IPRES', type: 'Pourcentages + plafonds', detail: 'Tranche A et B : Salarié %, Patronal %, Plafond (FCFA).' },
            { field: 'C. CSS', type: 'Pourcentages + plafond', detail: 'Maladie (salarié, patronal, plafond), Patronal AT/PF %.' },
            { field: 'D. TRIMF — Barème mensuel', type: 'Tableau de tranches', detail: <>Colonnes De (FCFA), À (FCFA — vide = illimité), Taux %. <Ui>Ajouter une tranche</Ui>, corbeille pour supprimer une ligne.</> },
            { field: 'E. IR — Impôt mensuel', type: 'Tableau de tranches', detail: 'Même éditeur que le TRIMF.' },
            { field: 'F. Heures normales & majorations', type: 'Nombres', detail: 'Heures normales / semaine, Majoration HS niveau 1 (%), niveau 2 (%).' }]
            } />
          
        </DocSection>

        <DocSection letter="2" Icon={PiggyBank} eyebrow="Onglet Masse salariale" title="Consulter une période" gradient={GRAD.red}>
          <p className="text-[13px] text-ink-700">Saisissez la <strong>Période</strong> (AAAA-MM), cliquez <Ui>Actualiser</Ui>.</p>
          <KpiDoc
            items={[
            { label: 'Brut total', desc: 'Somme des bruts.' },
            { label: 'Net total versé', desc: 'Somme des nets.' },
            { label: 'Cotis. patronales', desc: 'Part employeur.' },
            { label: 'Coût employeur', desc: 'Indicateur principal mis en avant.' }]
            } />
          
          <EnumList
            title="Détails & ventilations"
            columns={3}
            items={[
            { label: 'Compteurs', desc: 'Bulletins de la période, Employés concernés, Total cotisations sal., Total avances déduites.' },
            { label: 'Composantes brutes', desc: 'Primes imposables, indemnités exonérées, brut total.' },
            { label: 'Impôts retenus', desc: 'TRIMF, IR, cotisations salariales.' },
            { label: 'Par catégorie de règle', desc: 'Répartition des montants.' },
            { label: 'Par département', desc: 'Répartition par service.' },
            { label: 'Statuts du workflow', desc: <><Pill tone="success">payé</Pill> <Pill tone="accent">validé</Pill> <Pill tone="danger">rejeté</Pill></> }]
            } />
          
        </DocSection>

        <DocSection letter="3" Icon={FileText} eyebrow="Onglet Éléments manuels" title="Avances & rappels" gradient={GRAD.green}>
          <p className="text-[13px] text-ink-700">
            À gauche, recherchez l'employé (« Nom, prénom, matricule… », 50 résultats max). À droite, choisissez la{' '}
            <strong>Période</strong> : compteurs Ajouts (rappels), Retenues / avances, Solde net, et tableau Type · Libellé · Montant · Nature · Créé le.
          </p>
          <FieldTable
            title="Fenêtre « Nouvel élément manuel »"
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
          title="Exemple : accorder une avance de 50 000 FCFA"
          steps={[
          <>Onglet <Ui>Éléments manuels</Ui>, recherchez l'employé, période du mois courant.</>,
          <><Ui>Ajouter un élément</Ui> : Type <strong>Avance</strong>, Libellé « Avance de mars », Montant 50000, cochez « Est une retenue ».</>,
          <>Cliquez <Ui>Ajouter</Ui>.</>]
          }
          result="« Élément ajouté » ; la somme sera déduite du net au prochain calcul du bulletin." />
        

        <Messages
          items={[
          { tone: 'success', text: 'Configuration enregistrée', when: 'Blocs B à F sauvegardés.' },
          { tone: 'success', text: 'Régime par défaut enregistré', when: 'Bloc A.' },
          { tone: 'error', text: 'Choisis un régime', when: '« Définir » sans sélection.' },
          { tone: 'success', text: 'Élément ajouté', when: 'Aussi « Élément supprimé ».' }]
          } />
        

        <Callout variant="warning" title="Modifier un barème en cours de mois">
          <p>Les nouveaux taux s'appliquent aux bulletins calculés après l'enregistrement. Recalculez les brouillons du mois si nécessaire ; les bulletins validés restent verrouillés.</p>
        </Callout>
      </ChapterShell>
    </div>);

}