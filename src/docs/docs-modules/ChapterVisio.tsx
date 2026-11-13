import React from 'react';
import { Video, CalendarClock, UserPlus, Crown } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  FieldTable,
  ActionTable,
  StatusFlow,
  KpiDoc,
  Procedure,
  Messages } from
'./DocBlocks';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 29 — VISIO (salles privées)
   ════════════════════════════════════════════════════════════════ */
export function Chapter29Visio() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-29">
        <SectionTitle
          step="29"
          eyebrow={tt("Visio · Salles privées")}
          title={tt("Réunions vidéo sécurisées")}
          description={tt("Créez, planifiez et rejoignez des réunions privées avec vos employés. L'appel continue pendant que vous naviguez dans le reste du logiciel.")}
          Icon={Video}
          gradient={GRAD.red} />
        

        <WhereToFind path={['Menu', 'Visio']} route="/app/visio" />

        <KpiDoc
          items={[
          { label: tt("Total"), desc: tt("Toutes les réunions.") },
          { label: tt("Planifiées"), desc: tt("À venir.") },
          { label: tt("En direct"), desc: tt("En cours actuellement.") },
          { label: tt("Terminées"), desc: tt("Clôturées.") }]
          } />
        

        <StatusFlow
          linear
          states={[
          { label: tt("Planifiée"), tone: 'success', desc: tt("Créée, pas encore commencée.") },
          { label: tt("En direct"), tone: 'danger', desc: tt("Réunion en cours (point clignotant).") },
          { label: tt("Terminée"), tone: 'neutral', desc: tt("Fermée pour tous.") }]
          } />
        

        <DocSection letter="A" Icon={CalendarClock} eyebrow={tt("Nouvelle réunion")} title={tt("Créer une visio")} gradient={GRAD.yellow}>
          <FieldTable
            rows={[
            { field: 'Titre', type: 'Texte', required: true, detail: 'Ex. « Entretien annuel — Pierre Dupont ». « Titre requis » si vide.' },
            { field: 'Planifiée pour', type: 'Date et heure', detail: 'Laisser vide pour une réunion immédiate.' },
            { field: 'Durée prévue', type: 'Minutes', detail: 'Minimum 15, par pas de 15.' },
            { field: 'Participants', type: 'Sélection multiple', detail: 'Recherche « Rechercher un employé… », compteur « N sélectionné(s) ».' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Crown} eyebrow={tt("Carte réunion")} title={tt("Rejoindre, inviter, terminer")} gradient={GRAD.violet} intro="Le créateur de la réunion en est le modérateur (badge « Vous êtes modérateur »).">
          <ActionTable
            rows={[
            { action: 'Rejoindre', effect: 'Entre dans la salle (si la réunion n’est pas terminée).' },
            { action: 'Reprendre l’appel', effect: 'En-tête : revient à l’appel en cours après avoir navigué ailleurs.' },
            { action: 'Inviter', effect: 'Modérateur, réunion planifiée : ajoute des participants (« Inviter (n) »).' },
            { action: 'Terminer pour tous (✕)', effect: 'Modérateur : ferme la réunion pour tous les participants.', danger: true }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("Recherche par titre ou identifiant et filtres Toutes / Planifiée / En direct / Terminée. La liste se rafraîchit toutes les 30 secondes.")}</p>
        </DocSection>

        <Procedure
          title={tt("Exemple : planifier un point d'équipe")}
          steps={[
          <>{tt("Cliquez")}{" "}<Ui>{tt("Nouvelle réunion")}</Ui>{tt(". Titre « Point hebdo RH ».")}</>,
          <>{tt("Planifiée pour : lundi 09:00, durée 30 min.")}</>,
          <>{tt("Sélectionnez les 4 participants, puis")}{" "}<Ui>{tt("Créer la réunion")}</Ui>.</>,
          <>{tt("Le jour J, cliquez")}{" "}<Ui>{tt("Rejoindre")}</Ui>{" "}{tt("; à la fin, cliquez ✕ « Terminer pour tous ».")}</>]
          }
          result="« Réunion créée », puis « Réunion terminée » ; la carte passe en « Terminée »." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Réunion créée"), when: 'Création réussie.' },
          { tone: 'success', text: tt("N invitation(s) envoyée(s)"), when: 'Après « Inviter ».' },
          { tone: 'success', text: tt("Réunion terminée"), when: 'Fin pour tous.' },
          { tone: 'error', text: tt("Création impossible"), when: 'Réessayez ; vérifiez la date.' }]
          } />
        

        <Callout variant="tip" title={tt("Ajouter un participant oublié")} Icon={UserPlus}>
          <p>{tt("Tant que la réunion est « Planifiée », utilisez")}{" "}<Ui>{tt("Inviter")}</Ui>{" "}{tt("depuis sa carte : seuls les employés non encore invités sont à cocher.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}