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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 24 — GESTION DES CONGÉS
   ════════════════════════════════════════════════════════════════ */
export function Chapter24Conges() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-24">
        <SectionTitle
          step="24"
          eyebrow={tt("Absences planifiées")}
          title={tt("Gérer les congés : demandes, soldes et types")}
          description={tt("Les employés demandent leurs congés depuis leur espace ; vous les visualisez sur un planning, vous approuvez ou rejetez, vous ajustez les soldes et vous paramétrez chaque type de congé selon le droit sénégalais.")}
          Icon={Plane}
          gradient={GRAD.green} />
        

        <WhereToFind path={['Menu', 'Congés']} route="/app/conges" />

        <TabsOverview
          title={tt("Deux modes, trois vues")}
          tabs={[
          { name: 'Calendrier & demandes', Icon: CalendarRange, desc: tt("Planning mensuel des absences et file des demandes à traiter.") },
          { name: 'Gestion congé › Soldes', Icon: Scale, desc: tt("Droits, jours pris et disponibles par employé ; ajustements manuels.") },
          { name: 'Gestion congé › Paramètres congé', Icon: Settings2, desc: tt("Création et réglage des types de congé (acquisition, impact paie, règles).") }]
          } />
        

        <StatusFlow
          title={tt("Cycle de vie d'une demande de congé")}
          states={[
          { label: tt("En attente"), tone: 'accent', desc: tt("Soumise par l’employé, attend votre décision.") },
          { label: tt("Approuvé"), tone: 'success', desc: tt("Validée, à venir.") },
          { label: tt("En cours"), tone: 'info', desc: tt("La date de début est passée, l’employé est absent.") },
          { label: tt("Terminé"), tone: 'neutral', desc: tt("Congé fini ; clôturé.") },
          { label: tt("Rejeté"), tone: 'danger', desc: tt("Refusée avec un commentaire RH.") },
          { label: tt("Annulé"), tone: 'neutral', desc: tt("Annulée par le RH après coup.") }]
          } />
        

        <DocSection letter="A" Icon={CalendarRange} eyebrow={tt("Mode 1")} title={tt("Calendrier & demandes")} gradient={GRAD.yellow}>
          <KpiDoc
            items={[
            { label: tt("Demandes en attente"), desc: tt("À traiter en priorité.") },
            { label: tt("Congés en cours"), desc: tt("Employés absents aujourd’hui.") },
            { label: tt("Congés à venir"), desc: tt("Approuvés, pas encore commencés.") },
            { label: tt("Planning des absences"), desc: tt("Grille Lundi → Dimanche, 3 événements par jour max, puis « +N autre(s) ».") }]
            } />
          
          <FieldTable
            title={tt("Filtres")}
            rows={[
            { field: 'Mois affiché', type: 'Liste', detail: '12 mois avant / après le mois courant.' },
            { field: 'Statut de la demande', type: 'Liste', detail: 'Tous les statuts, En attente, Approuvé, En cours, Terminé, Rejeté, Annulé.' },
            { field: 'Type de congé', type: 'Liste', detail: 'Types que vous avez paramétrés.' },
            { field: 'Collaborateur', type: 'Liste', detail: 'Nom + matricule.' }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("Légende des couleurs : En attente (ambre), Approuvé (vert), En cours (bleu), Rejeté (rose), Terminé/annulé (gris), Jour férié (ambre foncé). Cliquez un jour pour voir ses événements.")}</p>
          <ActionTable
            title={tt("Panneau « Demande » (clic sur une demande)")}
            rows={[
            { action: 'Lecture', effect: 'Statut, type, dates de début/fin, jours ouvrés, demi-journées éventuelles, motif déclaré.' },
            { action: 'Réponse RH', effect: '« Commentaire transmis à l’employé… » — facultatif mais recommandé en cas de rejet.' },
            { action: 'Approuver', effect: 'Statut → Approuvé. Les jours sont réservés sur le solde.' },
            { action: 'Rejeter', effect: 'Statut → Rejeté. Le solde n’est pas touché.', danger: true },
            { action: 'Annuler la demande', effect: 'Visible si la demande n’est plus en attente. Libère les jours.', danger: true },
            { action: 'Clôturer les terminés', effect: 'En-tête : passe en Terminé tous les congés dont la date de fin est passée.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Scale} eyebrow={tt("Mode 2")} title={tt("Soldes")} gradient={GRAD.blue}>
          <p className="text-[13px] text-ink-700">{tt("Tableau Employé · Droits · Pris · Disponible, filtrable par employé et par")}{" "}<strong>{tt("Année")}</strong>{" "}{tt("(N+1 à N-2).")}{" "}<Ui>{tt("Voir")}</Ui>{" "}{tt("ouvre le détail : une carte par type de congé (solde disponible, mode d'acquisition, Droits, Acquis, Pris, Réservé, Reporté, Ajust.) et l'historique des mouvements (Date, Type, Congé, Jours, Avant, Après).")}</p>
          <FieldTable
            title={tt("Bloc « Ajustement RH »")}
            rows={[
            { field: 'Type de congé', type: 'Liste', required: true, detail: 'Le solde à corriger.' },
            { field: 'Jours (+ crédit / − débit)', type: 'Nombre (pas 0,5)', required: true, detail: 'Ex. 2 pour créditer, -1.5 pour débiter.' },
            { field: 'Motif', type: 'Texte', required: true, detail: 'Tracé dans l’historique (« Motif obligatoire »).' }]
            } />
          
        </DocSection>

        <DocSection letter="C" Icon={Settings2} eyebrow={tt("Mode 2")} title={tt("Paramètres congé — les types")} gradient={GRAD.violet}>
          <ActionTable
            rows={[
            { action: 'Référentiel légal', effect: 'Crée d’un clic les types légaux sénégalais (« Types légaux sénégalais initialisés »). À faire en premier.' },
            { action: 'Nouveau type', effect: 'Ouvre le formulaire de création.' },
            { action: 'Éditer', effect: 'Modifie un type (le code reste verrouillé).' },
            { action: 'Supprimer', effect: 'Supprime ou archive le type après confirmation.', danger: true }]
            } />
          
          <FieldTable
            title={tt("Formulaire d'un type de congé")}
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
            title={tt("Options à cocher (valeur par défaut)")}
            columns={3}
            items={[
            { label: tt("Vérifier le solde avant approbation"), tone: 'success', desc: tt("Activé.") },
            { label: tt("Report sur l'année suivante"), tone: 'success', desc: tt("Activé.") },
            { label: tt("Approbation requise"), tone: 'success', desc: tt("Activé.") },
            { label: tt("Déductible du salaire"), tone: 'neutral', desc: tt("Désactivé.") },
            { label: tt("Justificatif requis"), tone: 'neutral', desc: tt("Désactivé.") },
            { label: tt("Approbation automatique"), tone: 'neutral', desc: tt("Désactivé.") }]
            } />
          
        </DocSection>

        <Procedure
          title={tt("Exemple : traiter une demande de congé annuel")}
          steps={[
          <>{tt("Mode")}{" "}<Ui>{tt("Calendrier & demandes")}</Ui>{tt(", filtre Statut =")}{" "}<strong>{tt("En attente")}</strong>.</>,
          <>{tt("Cliquez la demande : vérifiez les dates et les jours ouvrés, puis regardez le planning du même mois pour repérer d'éventuels chevauchements dans l'équipe.")}</>,
          <>{tt("Contrôlez le solde dans")}{" "}<Ui>{tt("Gestion congé")}</Ui> › <Ui>{tt("Soldes")}</Ui> › <Ui>{tt("Voir")}</Ui>.</>,
          <>{tt("Revenez à la demande, saisissez « Bon congé ! » dans Réponse RH, cliquez")}{" "}<Ui>{tt("Approuver")}</Ui>.</>]
          }
          result="« Demande approuvée » ; l'employé est notifié, le congé passe en vert sur le planning et les jours sont réservés." />
        

        <Procedure
          title={tt("Exemple : créditer 2 jours de récupération")}
          steps={[
          <>{tt("Soldes ›")}{" "}<Ui>{tt("Voir")}</Ui>{" "}{tt("sur l'employé.")}</>,
          <>{tt("Ajustement RH : type Congé payé, Jours")}{" "}<code className="inline">2</code>{tt(", Motif « Récupération travail du samedi ».")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Appliquer l'ajustement")}</Ui>.</>]
          }
          result="« Solde ajusté » ; le mouvement apparaît dans l'historique avec le solde avant / après." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Demande approuvée"), when: 'Aussi « Demande rejetée », « Demande annulée ».' },
          { tone: 'success', text: tt("N congé(s) clôturé(s)"), when: 'Après « Clôturer les terminés ».' },
          { tone: 'error', text: tt("Nombre de jours invalide"), when: 'Ajustement sans nombre valide.' },
          { tone: 'error', text: tt("Motif obligatoire"), when: 'Ajustement sans motif.' },
          { tone: 'success', text: tt("Type créé"), when: 'Aussi « Type mis à jour », « Type supprimé ».' }]
          } />
        

        <Callout variant="info" title={tt("Lien avec la paie")} Icon={BookOpenCheck}>
          <p>{tt("L'")}<strong>{tt("Impact paie")}</strong>{" "}{tt("du type détermine le traitement sur le bulletin : un congé")}{" "}<Pill tone="danger">{tt("Sans solde")}</Pill>{" "}{tt("est retenu sur le salaire, un congé")}{" "}<Pill tone="success">{tt("Maintien complet")}</Pill>{" "}{tt("ne change rien au net.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}