import React from 'react';
import { Bell, Rss, Workflow, Archive } from 'lucide-react';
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
  Procedure,
  Messages } from
'./DocBlocks';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 28 — CENTRE DE NOTIFICATIONS & RÈGLES
   ════════════════════════════════════════════════════════════════ */
export function Chapter28Notifications() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-28">
        <SectionTitle
          step="28"
          eyebrow={tt("Vigilance automatique")}
          title={tt("Notifications et règles d'alerte")}
          description={tt("Le logiciel surveille pour vous : absences répétées, retards cumulés, fins de contrat, documents expirés, anniversaires… Vous décidez des règles ; les alertes arrivent dans un flux unique.")}
          Icon={Bell}
          gradient={GRAD.orange} />
        

        <WhereToFind path={['Menu', 'Notifications']} route="/app/notifications" />

        <p className="text-[13.5px] text-ink-700">{tt("L'en-tête indique « N non lue(s) » ou « Tout est au clair » (actualisé chaque minute).")}</p>

        <TabsOverview
          tabs={[
          { name: 'Flux', Icon: Rss, desc: tt("Toutes les notifications générées : lire, archiver, purger.") },
          { name: 'Règles', Icon: Workflow, desc: tt("Le moteur de règles qui génère les notifications.") }]
          } />
        

        <DocSection letter="A" Icon={Rss} eyebrow={tt("Onglet Flux")} title={tt("Lire et ranger")} gradient={GRAD.yellow}>
          <EnumList
            title={tt("Priorités")}
            columns={4}
            items={[
            { label: tt("Critique"), tone: 'danger' },
            { label: tt("Attention"), tone: 'accent' },
            { label: tt("Succès"), tone: 'success' },
            { label: tt("Info"), tone: 'info' }]
            } />
          
          <FieldTable
            title={tt("Filtres")}
            rows={[
            { field: 'Vue', type: 'Liste', detail: 'Notifications actives / Archives.' },
            { field: 'Période', type: 'Liste', detail: '7 derniers jours, 30 derniers jours, 3 derniers mois, Cette année, Toutes les dates.' },
            { field: 'Toutes / Non lues', type: 'Segments', detail: 'Avec compteurs (hors archives).' }]
            } />
          
          <ActionTable
            rows={[
            { action: 'Rafraîchir', effect: 'Recharge le flux.' },
            { action: 'Évaluer les règles', effect: 'Lance immédiatement le contrôle de toutes les règles actives.' },
            { action: 'Tout marquer lu', effect: 'Marque toutes les non lues comme lues.' },
            { action: 'Marquer lue', effect: 'Sur une notification non lue (badge « Nouveau »).' },
            { action: 'Archiver / Archiver la sélection (n)', effect: 'Range les notifications lues (cases à cocher pour plusieurs).' },
            { action: 'Purger', effect: 'Supprime les notifications de plus de 30 jours, après confirmation.', danger: true }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Workflow} eyebrow={tt("Onglet Règles")} title={tt("Créer une règle d'alerte")} gradient={GRAD.violet}>
          <ActionTable
            rows={[
            { action: 'Règles par défaut', effect: 'Crée un jeu de règles prêtes à l’emploi. Recommandé au démarrage.' },
            { action: 'Nouvelle règle', effect: 'Ouvre l’éditeur.' },
            { action: 'Activer / Désactiver', effect: 'Suspend une règle sans la supprimer.' },
            { action: 'Crayon / Corbeille', effect: 'Modifier / supprimer (« Supprimer la règle « nom » ? »).' }]
            } />
          
          <FieldTable
            rows={[
            { field: 'Nom de la règle', type: 'Texte', required: true, detail: 'Ex. « Absences répétées » (« Le nom est requis »).' },
            { field: 'Type de règle', type: 'Liste', detail: 'Absences consécutives, Cumul de retards, KPI atteint, Score d’évaluation, Fin de contrat, Anniversaire, Information personnelle, Formulaire non rempli, Formulaire rempli, Formulaire restant, Bulletin rejeté, Document expiré.' },
            { field: 'Priorité', type: 'Liste', detail: 'Info, Attention, Critique, Succès.' },
            { field: "Type d'entité ciblée", type: 'Liste', detail: 'employe, formulaire, bulletin, document, autre.' },
            { field: 'Cible', type: 'Liste', detail: 'tous, employes (liste à cocher, vide = tous), departement, poste, formulaire_ids (liste à cocher).' },
            { field: 'Conditions de déclenchement', type: 'Selon le type', detail: <>{tt("Absences consécutives →")}{" "}<em>{tt("Jours consécutifs")}</em>{" "}{tt("· Cumul de retards →")}{" "}<em>{tt("Cumul retard (minutes)")}</em> + <em>{tt("Période")}</em>{" "}{tt("(Mois) · KPI atteint → Oui/Non · Fin de contrat →")}{" "}<em>{tt("Jours avant expiration")}</em>{" "}{tt("· Formulaire non rempli →")}{" "}<em>{tt("Date limite")}</em>{tt(". Les autres types n'ont pas de condition.")}</> },
            { field: 'Titre / Corps du message', type: 'Texte', detail: 'Contenu de la notification générée.' },
            { field: 'Déclencheur', type: 'Liste', detail: 'Automatique ou Manuel (via « Évaluer les règles »).' },
            { field: 'Règle active', type: 'Case', detail: 'Active dès l’enregistrement.' }]
            } />
          
        </DocSection>

        <Procedure
          title={tt("Exemple : être alerté 30 jours avant chaque fin de CDD")}
          steps={[
          <>{tt("Onglet")}{" "}<Ui>{tt("Règles")}</Ui> › <Ui>{tt("Nouvelle règle")}</Ui>.</>,
          <>{tt("Nom « Fin de CDD à J-30 », Type")}{" "}<strong>{tt("Fin de contrat")}</strong>{tt(", Priorité")}{" "}<Pill tone="accent">{tt("Attention")}</Pill>{tt(", Cible")}{" "}<strong>tous</strong>.</>,
          <>{tt("Condition : Jours avant expiration =")}{" "}<code className="inline">30</code>.</>,
          <>{tt("Titre « Contrat bientôt échu », Corps « Préparez le renouvellement ou la fin de contrat. » ; Déclencheur")}{" "}<strong>{tt("Automatique")}</strong>{" "}{tt("; cochez Règle active.")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Créer la règle")}</Ui>{tt(", puis")}{" "}<Ui>{tt("Évaluer les règles")}</Ui>{" "}{tt("dans le Flux pour un premier passage.")}</>]
          }
          result="une notification apparaît pour chaque CDD qui se termine dans 30 jours, et remonte sur le tableau de bord." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Évaluation des règles terminée"), when: 'Après « Évaluer les règles ».' },
          { tone: 'success', text: tt("N marquée(s) lue(s)"), when: 'Après « Tout marquer lu ».' },
          { tone: 'success', text: tt("N notification(s) archivée(s)"), when: 'Archivage groupé.' },
          { tone: 'success', text: tt("Règle créée"), when: 'Aussi « Règle mise à jour », « Règle supprimée ».' },
          { tone: 'error', text: tt("Le nom est requis"), when: 'Règle sans nom.' }]
          } />
        

        <Callout variant="tip" title={tt("Gardez un flux lisible")} Icon={Archive}>
          <p>{tt("Archivez chaque semaine ce qui est traité et purgez une fois par mois. Seules les notifications lues peuvent être archivées.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}