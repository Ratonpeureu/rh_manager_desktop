import React from 'react';
import { Plane, CalendarRange, Scale, Settings2, BookOpenCheck } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  TabsOverview,
  DocSection,
  KpiDoc,
  FieldTable,
  ActionTable,
  StatusFlow,
  Procedure,
  Messages,
  EnumList } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 24 — GESTION DES CONGÉS
   ════════════════════════════════════════════════════════════════ */
export function Chapter24Conges() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-24">
        <SectionTitle
          step="24"
          eyebrow="Absences planifiées"
          title="Gérer les congés : demandes, soldes et types"
          description="Les employés demandent leurs congés depuis leur espace ; vous les visualisez sur un planning, vous approuvez ou rejetez, vous ajustez les soldes et vous paramétrez chaque type de congé selon le droit sénégalais."
          Icon={Plane}
          gradient={GRAD.green} />
        

        <WhereToFind path={['Menu', 'Congés']} route="/app/conges" />

        <TabsOverview
          title="Deux modes, trois vues"
          tabs={[
          { name: 'Calendrier & demandes', Icon: CalendarRange, desc: 'Planning mensuel des absences et file des demandes à traiter.' },
          { name: 'Gestion congé › Soldes', Icon: Scale, desc: 'Droits, jours pris et disponibles par employé ; ajustements manuels.' },
          { name: 'Gestion congé › Paramètres congé', Icon: Settings2, desc: 'Création et réglage des types de congé (acquisition, impact paie, règles).' }]
          } />
        

        <StatusFlow
          title="Cycle de vie d'une demande de congé"
          states={[
          { label: 'En attente', tone: 'accent', desc: 'Soumise par l’employé, attend votre décision.' },
          { label: 'Approuvé', tone: 'success', desc: 'Validée, à venir.' },
          { label: 'En cours', tone: 'info', desc: 'La date de début est passée, l’employé est absent.' },
          { label: 'Terminé', tone: 'neutral', desc: 'Congé fini ; clôturé.' },
          { label: 'Rejeté', tone: 'danger', desc: 'Refusée avec un commentaire RH.' },
          { label: 'Annulé', tone: 'neutral', desc: 'Annulée par le RH après coup.' }]
          } />
        

        <DocSection letter="A" Icon={CalendarRange} eyebrow="Mode 1" title="Calendrier & demandes" gradient={GRAD.yellow}>
          <KpiDoc
            items={[
            { label: 'Demandes en attente', desc: 'À traiter en priorité.' },
            { label: 'Congés en cours', desc: 'Employés absents aujourd’hui.' },
            { label: 'Congés à venir', desc: 'Approuvés, pas encore commencés.' },
            { label: 'Planning des absences', desc: 'Grille Lundi → Dimanche, 3 événements par jour max, puis « +N autre(s) ».' }]
            } />
          
          <FieldTable
            title="Filtres"
            rows={[
            { field: 'Mois affiché', type: 'Liste', detail: '12 mois avant / après le mois courant.' },
            { field: 'Statut de la demande', type: 'Liste', detail: 'Tous les statuts, En attente, Approuvé, En cours, Terminé, Rejeté, Annulé.' },
            { field: 'Type de congé', type: 'Liste', detail: 'Types que vous avez paramétrés.' },
            { field: 'Collaborateur', type: 'Liste', detail: 'Nom + matricule.' }]
            } />
          
          <p className="text-[13px] text-ink-600">
            Légende des couleurs : En attente (ambre), Approuvé (vert), En cours (bleu), Rejeté (rose),
            Terminé/annulé (gris), Jour férié (ambre foncé). Cliquez un jour pour voir ses événements.
          </p>
          <ActionTable
            title="Panneau « Demande » (clic sur une demande)"
            rows={[
            { action: 'Lecture', effect: 'Statut, type, dates de début/fin, jours ouvrés, demi-journées éventuelles, motif déclaré.' },
            { action: 'Réponse RH', effect: '« Commentaire transmis à l’employé… » — facultatif mais recommandé en cas de rejet.' },
            { action: 'Approuver', effect: 'Statut → Approuvé. Les jours sont réservés sur le solde.' },
            { action: 'Rejeter', effect: 'Statut → Rejeté. Le solde n’est pas touché.', danger: true },
            { action: 'Annuler la demande', effect: 'Visible si la demande n’est plus en attente. Libère les jours.', danger: true },
            { action: 'Clôturer les terminés', effect: 'En-tête : passe en Terminé tous les congés dont la date de fin est passée.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Scale} eyebrow="Mode 2" title="Soldes" gradient={GRAD.blue}>
          <p className="text-[13px] text-ink-700">
            Tableau Employé · Droits · Pris · Disponible, filtrable par employé et par <strong>Année</strong>{' '}
            (N+1 à N-2). <Ui>Voir</Ui> ouvre le détail : une carte par type de congé (solde disponible,
            mode d'acquisition, Droits, Acquis, Pris, Réservé, Reporté, Ajust.) et l'historique des
            mouvements (Date, Type, Congé, Jours, Avant, Après).
          </p>
          <FieldTable
            title="Bloc « Ajustement RH »"
            rows={[
            { field: 'Type de congé', type: 'Liste', required: true, detail: 'Le solde à corriger.' },
            { field: 'Jours (+ crédit / − débit)', type: 'Nombre (pas 0,5)', required: true, detail: 'Ex. 2 pour créditer, -1.5 pour débiter.' },
            { field: 'Motif', type: 'Texte', required: true, detail: 'Tracé dans l’historique (« Motif obligatoire »).' }]
            } />
          
        </DocSection>

        <DocSection letter="C" Icon={Settings2} eyebrow="Mode 2" title="Paramètres congé — les types" gradient={GRAD.violet}>
          <ActionTable
            rows={[
            { action: 'Référentiel légal', effect: 'Crée d’un clic les types légaux sénégalais (« Types légaux sénégalais initialisés »). À faire en premier.' },
            { action: 'Nouveau type', effect: 'Ouvre le formulaire de création.' },
            { action: 'Éditer', effect: 'Modifie un type (le code reste verrouillé).' },
            { action: 'Supprimer', effect: 'Supprime ou archive le type après confirmation.', danger: true }]
            } />
          
          <FieldTable
            title="Formulaire d'un type de congé"
            rows={[
            { field: 'Code', type: 'Texte MAJUSCULE', required: true, detail: 'Identifiant court, non modifiable ensuite (ex. CP, MAL, MAT).' },
            { field: 'Libellé', type: 'Texte', required: true, detail: 'Nom affiché aux employés.' },
            { field: 'Couleur', type: 'Couleur', detail: 'Couleur sur le planning (#3B82F6 par défaut).' },
            { field: "Mode d'acquisition", type: 'Liste', detail: 'Mensuel, Annuel, Manuel, Aucun.' },
            { field: 'Impact paie', type: 'Liste', detail: 'Congé payé, Sans solde, Maintien complet, Indemnisé.' },
            { field: 'Taux mensuel (j)', type: 'Nombre', detail: 'Jours acquis par mois (mode Mensuel).' },
            { field: 'Droits annuels (j)', type: 'Nombre', detail: '30 par défaut.' },
            { field: 'Plafond cumul / Plafond report (j)', type: 'Nombre', detail: 'Vide = illimité.' },
            { field: 'Durée min / max (j)', type: 'Nombre', detail: 'Min 0,5 par défaut (demi-journée).' },
            { field: 'Préavis (jours)', type: 'Nombre', detail: 'Délai minimum entre demande et départ.' },
            { field: 'Ancienneté min (mois)', type: 'Nombre', detail: 'Ancienneté requise pour y avoir droit.' },
            { field: "Ordre d'affichage", type: 'Nombre', detail: '10 par défaut.' },
            { field: 'Libellé du justificatif', type: 'Texte', detail: 'Si « Justificatif requis » est coché (ex. « Certificat médical »).' }]
            } />
          
          <EnumList
            title="Options à cocher (valeur par défaut)"
            columns={3}
            items={[
            { label: 'Vérifier le solde avant approbation', tone: 'success', desc: 'Activé.' },
            { label: "Report sur l'année suivante", tone: 'success', desc: 'Activé.' },
            { label: 'Approbation requise', tone: 'success', desc: 'Activé.' },
            { label: 'Déductible du salaire', tone: 'neutral', desc: 'Désactivé.' },
            { label: 'Justificatif requis', tone: 'neutral', desc: 'Désactivé.' },
            { label: 'Approbation automatique', tone: 'neutral', desc: 'Désactivé.' }]
            } />
          
        </DocSection>

        <Procedure
          title="Exemple : traiter une demande de congé annuel"
          steps={[
          <>Mode <Ui>Calendrier & demandes</Ui>, filtre Statut = <strong>En attente</strong>.</>,
          <>Cliquez la demande : vérifiez les dates et les jours ouvrés, puis regardez le planning du même mois pour repérer d'éventuels chevauchements dans l'équipe.</>,
          <>Contrôlez le solde dans <Ui>Gestion congé</Ui> › <Ui>Soldes</Ui> › <Ui>Voir</Ui>.</>,
          <>Revenez à la demande, saisissez « Bon congé ! » dans Réponse RH, cliquez <Ui>Approuver</Ui>.</>]
          }
          result="« Demande approuvée » ; l'employé est notifié, le congé passe en vert sur le planning et les jours sont réservés." />
        

        <Procedure
          title="Exemple : créditer 2 jours de récupération"
          steps={[
          <>Soldes › <Ui>Voir</Ui> sur l'employé.</>,
          <>Ajustement RH : type Congé payé, Jours <code className="inline">2</code>, Motif « Récupération travail du samedi ».</>,
          <>Cliquez <Ui>Appliquer l'ajustement</Ui>.</>]
          }
          result="« Solde ajusté » ; le mouvement apparaît dans l'historique avec le solde avant / après." />
        

        <Messages
          items={[
          { tone: 'success', text: 'Demande approuvée', when: 'Aussi « Demande rejetée », « Demande annulée ».' },
          { tone: 'success', text: 'N congé(s) clôturé(s)', when: 'Après « Clôturer les terminés ».' },
          { tone: 'error', text: 'Nombre de jours invalide', when: 'Ajustement sans nombre valide.' },
          { tone: 'error', text: 'Motif obligatoire', when: 'Ajustement sans motif.' },
          { tone: 'success', text: 'Type créé', when: 'Aussi « Type mis à jour », « Type supprimé ».' }]
          } />
        

        <Callout variant="info" title="Lien avec la paie" Icon={BookOpenCheck}>
          <p>
            L'<strong>Impact paie</strong> du type détermine le traitement sur le bulletin : un congé{' '}
            <Pill tone="danger">Sans solde</Pill> est retenu sur le salaire, un congé{' '}
            <Pill tone="success">Maintien complet</Pill> ne change rien au net.
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}