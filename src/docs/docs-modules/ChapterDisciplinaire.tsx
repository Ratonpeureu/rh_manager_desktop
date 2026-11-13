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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 26 — DISCIPLINAIRE
   ════════════════════════════════════════════════════════════════ */
export function Chapter26Disciplinaire() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-26">
        <SectionTitle
          step="26"
          eyebrow={tt("Procédures formelles")}
          title={tt("Demandes d'explication, sanctions et mises à pied")}
          description={tt("Un circuit disciplinaire traçable de bout en bout : vous demandez une justification, l'employé répond, vous décidez. Une sanction peut produire une retenue sur le bulletin et bloquer des jours dans le planning et le pointage.")}
          Icon={Gavel}
          gradient={GRAD.red} />
        

        <WhereToFind path={['Menu', 'Disciplinaire']} route="/app/disciplinaire" />

        <TabsOverview
          tabs={[
          { name: 'Tableau de bord', Icon: LayoutDashboard, desc: tt("Synthèse en lecture seule : demandes, sanctions, jours suspendus.") },
          { name: 'Demandes RH', Icon: FileWarning, desc: tt("Lettres formelles adressées aux employés et décisions.") },
          { name: 'Sanctions', Icon: Gavel, desc: tt("Sanctions appliquées, retenues, recours.") },
          { name: 'Jours de mise à pied', Icon: CalendarX, desc: tt("Jours suspendus lus par la paie et le pointage.") }]
          } />
        

        <DocSection letter="A" Icon={LayoutDashboard} eyebrow={tt("Onglet 1")} title={tt("Tableau de bord")} gradient={GRAD.ink}>
          <EnumList
            title={tt("Les 3 blocs")}
            columns={3}
            items={[
            { label: tt("Demandes RH"), desc: tt("Total, En attente, Répondu, Ignoré, Clôturé.") },
            { label: tt("Sanctions"), desc: tt("Total, En attente paie, Appliquées, Annulées, Total retenu (FCFA).") },
            { label: tt("Jours de mise à pied"), desc: tt("Jours suspendus actifs, groupés par période AAAA-MM.") }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={FileWarning} eyebrow={tt("Onglet 2")} title={tt("Demandes formelles")} gradient={GRAD.orange}>
          <EnumList
            title={tt("Types de demande")}
            columns={3}
            items={[
            { label: tt("Justification d'absence") },
            { label: tt("Justification de retard") },
            { label: tt("Demande d'explication") },
            { label: tt("Avertissement") },
            { label: tt("Mise en demeure") },
            { label: tt("Autre") }]
            } />
          
          <StatusFlow
            states={[
            { label: tt("En attente"), tone: 'neutral', desc: tt("Envoyée, l’employé n’a pas encore répondu.") },
            { label: tt("Répondu"), tone: 'accent', desc: tt("L’employé a répondu : à vous de décider.") },
            { label: tt("Ignoré"), tone: 'danger', desc: tt("Échéance dépassée sans réponse.") },
            { label: tt("Action RH"), tone: 'accent', desc: tt("Une décision RH est en cours.") },
            { label: tt("Clôturé"), tone: 'success', desc: tt("Décision prise, dossier fermé.") }]
            } />
          
          <FieldTable
            title={tt("Fenêtre « Nouvelle demande » (Demande RH → employé)")}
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
            { action: 'Décider', effect: <>{tt("Visible si En attente / Répondu / Ignoré. Choix :")}{" "}<Pill tone="info">{tt("Sans suite")}</Pill> <Pill tone="success">{tt("Accepté")}</Pill> <Pill tone="danger">{tt("Sanction")}</Pill>{" "}{tt("+ note. « Sanction » ouvre directement le formulaire de sanction.")}</> },
            { action: 'Marquer ignorées', effect: 'Passe en Ignoré toutes les demandes dont l’échéance est dépassée.' }]
            } />
          
        </DocSection>

        <DocSection letter="C" Icon={Scale} eyebrow={tt("Onglet 3")} title={tt("Sanctions")} gradient={GRAD.red}>
          <EnumList
            title={tt("Types de sanction")}
            columns={3}
            items={[
            { label: tt("Avertissement écrit") },
            { label: tt("Blâme") },
            { label: tt("Mise à pied") },
            { label: tt("Retenue sur salaire") },
            { label: tt("Licenciement") },
            { label: tt("Autre") }]
            } />
          
          <StatusFlow
            linear
            states={[
            { label: tt("Notifiée"), tone: 'neutral', desc: tt("Sanction créée et notifiée.") },
            { label: tt("En attente paie"), tone: 'accent', desc: tt("Retenue prévue sur la période.") },
            { label: tt("Appliquée"), tone: 'success', desc: tt("Prise en compte sur le bulletin.") },
            { label: tt("Annulée"), tone: 'danger', desc: tt("Annulée (recours ou erreur).") }]
            } />
          
          <FieldTable
            title={tt("Formulaire de sanction")}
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
            title={tt("Dans le détail d'une sanction")}
            rows={[
            { action: 'Statuer sur le recours', effect: <>{tt("Si l'employé a contesté :")}{" "}<Pill tone="info">{tt("Maintenu")}</Pill> <Pill tone="danger">{tt("Annuler")}</Pill> <Pill tone="accent">{tt("Alléger")}</Pill>{" "}{tt("(nouveau montant obligatoire) + note, puis")}{" "}<Ui>{tt("Enregistrer la décision")}</Ui>.</> },
            { action: 'Marquer appliquée', effect: 'Confirme la prise en compte.' },
            { action: 'Annuler la sanction', effect: 'Avec note d’annulation, après confirmation.', danger: true }]
            } />
          
        </DocSection>

        <DocSection letter="D" Icon={CalendarX} eyebrow={tt("Onglet 4")} title={tt("Jours de mise à pied")} gradient={GRAD.ink}>
          <p className="text-[13px] text-ink-700">{tt("Lecture seule, filtrable par période : Date, Période, Statut")}{" "}<Pill tone="danger">{tt("Suspendu")}</Pill>{tt(", Employé, Sanction. Ces jours ne sont ni payés ni attendus au pointage.")}</p>
        </DocSection>

        <Procedure
          title={tt("Exemple : absence injustifiée → mise à pied de 2 jours")}
          steps={[
          <>{tt("Onglet")}{" "}<Ui>{tt("Demandes RH")}</Ui> › <Ui>{tt("Nouvelle demande")}</Ui> : type <strong>{tt("Justification d'absence")}</strong>{tt(", objet « Absence du 03/06/2026 », délai 3 jours, cliquez")}{" "}<Ui>{tt("Envoyer")}</Ui>.</>,
          <>{tt("L'employé répond (statut")}{" "}<Pill tone="accent">{tt("Répondu")}</Pill>{tt(") ou ne répond pas (cliquez")}{" "}<Ui>{tt("Marquer ignorées")}</Ui>{" "}{tt("après l'échéance).")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Décider")}</Ui> › <strong>{tt("Sanction")}</strong>{tt(". Type « Mise à pied », libellé, période 2026-06, dates")}{" "}<code className="inline">2026-06-10, 2026-06-11</code>{tt(", mode « Prorata jours », cochez Effet paie et Effet planning.")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Valider")}</Ui>.</>]
          }
          result="« Décision enregistrée » ; les 2 jours apparaissent dans « Jours de mise à pied », la retenue est calculée sur le bulletin de juin." />
        

        <Messages
          items={[
          { tone: 'error', text: tt("Sélectionne un employé"), when: 'Aussi « Objet obligatoire », « Message obligatoire ».' },
          { tone: 'success', text: tt("Demande créée"), when: 'Lettre envoyée.' },
          { tone: 'success', text: tt("N demande(s) marquée(s) ignorée(s)"), when: 'Après « Marquer ignorées ».' },
          { tone: 'success', text: tt("Sanction appliquée"), when: 'Création d’une sanction directe.' },
          { tone: 'success', text: tt("Recours statué"), when: 'Décision sur recours enregistrée.' },
          { tone: 'success', text: tt("Sanction annulée"), when: 'Annulation confirmée.' }]
          } />
        

        <Callout variant="warning" title={tt("Respectez le contradictoire")}>
          <p>{tt("Avant toute sanction lourde, envoyez toujours une demande d'explication et attendez l'échéance. Le module conserve la preuve de chaque étape (dates, réponses, décisions).")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}