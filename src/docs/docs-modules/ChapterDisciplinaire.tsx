import React from 'react';
import { Gavel, LayoutDashboard, FileWarning, CalendarX, Scale } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  TabsOverview,
  DocSection,
  FieldTable,
  ActionTable,
  StatusFlow,
  EnumList,
  Procedure,
  Messages } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 26 — DISCIPLINAIRE
   ════════════════════════════════════════════════════════════════ */
export function Chapter26Disciplinaire() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-26">
        <SectionTitle
          step="26"
          eyebrow="Procédures formelles"
          title="Demandes d'explication, sanctions et mises à pied"
          description="Un circuit disciplinaire traçable de bout en bout : vous demandez une justification, l'employé répond, vous décidez. Une sanction peut produire une retenue sur le bulletin et bloquer des jours dans le planning et le pointage."
          Icon={Gavel}
          gradient={GRAD.red} />
        

        <WhereToFind path={['Menu', 'Disciplinaire']} route="/app/disciplinaire" />

        <TabsOverview
          tabs={[
          { name: 'Tableau de bord', Icon: LayoutDashboard, desc: 'Synthèse en lecture seule : demandes, sanctions, jours suspendus.' },
          { name: 'Demandes RH', Icon: FileWarning, desc: 'Lettres formelles adressées aux employés et décisions.' },
          { name: 'Sanctions', Icon: Gavel, desc: 'Sanctions appliquées, retenues, recours.' },
          { name: 'Jours de mise à pied', Icon: CalendarX, desc: 'Jours suspendus lus par la paie et le pointage.' }]
          } />
        

        <DocSection letter="A" Icon={LayoutDashboard} eyebrow="Onglet 1" title="Tableau de bord" gradient={GRAD.ink}>
          <EnumList
            title="Les 3 blocs"
            columns={3}
            items={[
            { label: 'Demandes RH', desc: 'Total, En attente, Répondu, Ignoré, Clôturé.' },
            { label: 'Sanctions', desc: 'Total, En attente paie, Appliquées, Annulées, Total retenu (FCFA).' },
            { label: 'Jours de mise à pied', desc: 'Jours suspendus actifs, groupés par période AAAA-MM.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={FileWarning} eyebrow="Onglet 2" title="Demandes formelles" gradient={GRAD.orange}>
          <EnumList
            title="Types de demande"
            columns={3}
            items={[
            { label: "Justification d'absence" },
            { label: 'Justification de retard' },
            { label: "Demande d'explication" },
            { label: 'Avertissement' },
            { label: 'Mise en demeure' },
            { label: 'Autre' }]
            } />
          
          <StatusFlow
            states={[
            { label: 'En attente', tone: 'neutral', desc: 'Envoyée, l’employé n’a pas encore répondu.' },
            { label: 'Répondu', tone: 'accent', desc: 'L’employé a répondu : à vous de décider.' },
            { label: 'Ignoré', tone: 'danger', desc: 'Échéance dépassée sans réponse.' },
            { label: 'Action RH', tone: 'accent', desc: 'Une décision RH est en cours.' },
            { label: 'Clôturé', tone: 'success', desc: 'Décision prise, dossier fermé.' }]
            } />
          
          <FieldTable
            title="Fenêtre « Nouvelle demande » (Demande RH → employé)"
            rows={[
            { field: 'Employé concerné', type: 'Recherche', required: true, detail: 'Par nom, prénom ou matricule.' },
            { field: 'Type de demande', type: 'Liste', required: true, detail: 'Voir ci-dessus.' },
            { field: 'Objet', type: 'Texte', required: true, detail: 'Ex. « Absence non justifiée du 01/06/2026 ».' },
            { field: 'Message', type: 'Texte long', required: true, detail: 'Corps de la lettre.' },
            { field: 'Délai de réponse (jours ouvrés)', type: '1 à 30', detail: '3 par défaut.' },
            { field: 'Notifier par email interne', type: 'Case', detail: 'Cochée par défaut.' }]
            } />
          
          <ActionTable
            rows={[
            { action: 'Détail', effect: 'Message, contexte, réponse de l’employé, décision RH.' },
            { action: 'Décider', effect: <>Visible si En attente / Répondu / Ignoré. Choix : <Pill tone="info">Sans suite</Pill> <Pill tone="success">Accepté</Pill> <Pill tone="danger">Sanction</Pill> + note. « Sanction » ouvre directement le formulaire de sanction.</> },
            { action: 'Marquer ignorées', effect: 'Passe en Ignoré toutes les demandes dont l’échéance est dépassée.' }]
            } />
          
        </DocSection>

        <DocSection letter="C" Icon={Scale} eyebrow="Onglet 3" title="Sanctions" gradient={GRAD.red}>
          <EnumList
            title="Types de sanction"
            columns={3}
            items={[
            { label: 'Avertissement écrit' },
            { label: 'Blâme' },
            { label: 'Mise à pied' },
            { label: 'Retenue sur salaire' },
            { label: 'Licenciement' },
            { label: 'Autre' }]
            } />
          
          <StatusFlow
            linear
            states={[
            { label: 'Notifiée', tone: 'neutral', desc: 'Sanction créée et notifiée.' },
            { label: 'En attente paie', tone: 'accent', desc: 'Retenue prévue sur la période.' },
            { label: 'Appliquée', tone: 'success', desc: 'Prise en compte sur le bulletin.' },
            { label: 'Annulée', tone: 'danger', desc: 'Annulée (recours ou erreur).' }]
            } />
          
          <FieldTable
            title="Formulaire de sanction"
            rows={[
            { field: 'Employé concerné', type: 'Recherche', required: true, detail: 'Absent si la sanction vient d’une décision.' },
            { field: 'Type de sanction', type: 'Liste', required: true, detail: '' },
            { field: 'Libellé', type: 'Texte', required: true, detail: 'Titre de la sanction.' },
            { field: 'Motif', type: 'Texte long', detail: 'Faits reprochés.' },
            { field: 'Période de paie', type: 'AAAA-MM', detail: 'Mois de déduction.' },
            { field: 'Dates de mise à pied', type: 'Dates séparées par virgules', detail: 'Ex. 2026-06-10, 2026-06-11' },
            { field: 'Mode de retenue', type: 'Liste', detail: 'Aucune retenue, Fixe (FCFA) → Montant fixe, Pourcentage du brut → %, Prorata jours (mise à pied), Horaire → Nombre d’heures à retenir.' },
            { field: 'Effet paie', type: 'Case', detail: 'Crée une retenue sur le bulletin de la période.' },
            { field: 'Effet planning', type: 'Case', detail: 'Enregistre les jours de mise à pied.' },
            { field: 'Notifier par email interne', type: 'Case', detail: 'Cochée par défaut.' }]
            } />
          
          <ActionTable
            title="Dans le détail d'une sanction"
            rows={[
            { action: 'Statuer sur le recours', effect: <>Si l'employé a contesté : <Pill tone="info">Maintenu</Pill> <Pill tone="danger">Annuler</Pill> <Pill tone="accent">Alléger</Pill> (nouveau montant obligatoire) + note, puis <Ui>Enregistrer la décision</Ui>.</> },
            { action: 'Marquer appliquée', effect: 'Confirme la prise en compte.' },
            { action: 'Annuler la sanction', effect: 'Avec note d’annulation, après confirmation.', danger: true }]
            } />
          
        </DocSection>

        <DocSection letter="D" Icon={CalendarX} eyebrow="Onglet 4" title="Jours de mise à pied" gradient={GRAD.ink}>
          <p className="text-[13px] text-ink-700">Lecture seule, filtrable par période : Date, Période, Statut <Pill tone="danger">Suspendu</Pill>, Employé, Sanction. Ces jours ne sont ni payés ni attendus au pointage.</p>
        </DocSection>

        <Procedure
          title="Exemple : absence injustifiée → mise à pied de 2 jours"
          steps={[
          <>Onglet <Ui>Demandes RH</Ui> › <Ui>Nouvelle demande</Ui> : type <strong>Justification d'absence</strong>, objet « Absence du 03/06/2026 », délai 3 jours, cliquez <Ui>Envoyer</Ui>.</>,
          <>L'employé répond (statut <Pill tone="accent">Répondu</Pill>) ou ne répond pas (cliquez <Ui>Marquer ignorées</Ui> après l'échéance).</>,
          <>Cliquez <Ui>Décider</Ui> › <strong>Sanction</strong>. Type « Mise à pied », libellé, période 2026-06, dates <code className="inline">2026-06-10, 2026-06-11</code>, mode « Prorata jours », cochez Effet paie et Effet planning.</>,
          <>Cliquez <Ui>Valider</Ui>.</>]
          }
          result="« Décision enregistrée » ; les 2 jours apparaissent dans « Jours de mise à pied », la retenue est calculée sur le bulletin de juin." />
        

        <Messages
          items={[
          { tone: 'error', text: 'Sélectionne un employé', when: 'Aussi « Objet obligatoire », « Message obligatoire ».' },
          { tone: 'success', text: 'Demande créée', when: 'Lettre envoyée.' },
          { tone: 'success', text: 'N demande(s) marquée(s) ignorée(s)', when: 'Après « Marquer ignorées ».' },
          { tone: 'success', text: 'Sanction appliquée', when: 'Création d’une sanction directe.' },
          { tone: 'success', text: 'Recours statué', when: 'Décision sur recours enregistrée.' },
          { tone: 'success', text: 'Sanction annulée', when: 'Annulation confirmée.' }]
          } />
        

        <Callout variant="warning" title="Respectez le contradictoire">
          <p>
            Avant toute sanction lourde, envoyez toujours une demande d'explication et attendez
            l'échéance. Le module conserve la preuve de chaque étape (dates, réponses, décisions).
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}