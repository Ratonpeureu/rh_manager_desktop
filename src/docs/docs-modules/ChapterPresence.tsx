import React from 'react';
import { Fingerprint, MousePointerClick, Users, Keyboard, Moon, CalendarDays, CalendarPlus, Bell, Grid3x3 } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  KpiDoc,
  FieldTable,
  ActionTable,
  EnumList,
  Procedure,
  Messages,
  Shortcuts } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 18 — POINTAGE (station de badgeage temps réel)
   ════════════════════════════════════════════════════════════════ */
export function Chapter18Pointage() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-18">
        <SectionTitle
          step="18"
          eyebrow="Station de badgeage · Temps réel"
          title="Pointer les arrivées, pauses et départs"
          description="Une interface de borne pensée pour l'accueil ou un poste partagé : on choisit l'action, on touche l'employé, c'est enregistré. Deux gestes, une confirmation visuelle, aucun formulaire."
          Icon={Fingerprint}
          gradient={GRAD.green} />
        

        <WhereToFind path={['Menu', 'Pointage']} route="/app/pointage" />

        <div className="doc-prose">
          <p>
            L'en-tête affiche « Pointage temps réel », le rappel du geste{' '}
            <em>« 1. Choisis l'action · 2. Sélectionne l'employé »</em> et une horloge à la seconde. Les
            pointages alimentent la présence du tableau de bord, le calendrier de présence et le moteur
            de paie (heures travaillées, heures supplémentaires).
          </p>
        </div>

        <KpiDoc
          items={[
          { label: 'Effectif', desc: 'Total des employés.' },
          { label: 'En service', desc: 'Arrivée pointée, pas de pause en cours.' },
          { label: 'En pause', desc: 'Pause commencée, non terminée.' },
          { label: 'Absents', desc: 'Aucun pointage aujourd’hui.' }]
          } />
        

        <DocSection letter="1" Icon={MousePointerClick} eyebrow="Étape 1" title="Choisir l'action" gradient={GRAD.yellow}>
          <EnumList
            title="Les 4 actions (touches 1 à 4)"
            columns={4}
            items={[
            { label: 'Arrivée', tone: 'success', desc: 'Touche 1 — « Entrée du jour ».' },
            { label: 'Pause', tone: 'warning', desc: 'Touche 2 — « Début de pause ».' },
            { label: 'Fin pause', tone: 'info', desc: 'Touche 3 — « Reprise du travail ».' },
            { label: 'Départ', tone: 'danger', desc: 'Touche 4 — « Sortie du jour ».' }]
            } />
          
          <p className="text-[13px] text-ink-600">L'action active affiche le badge « Sélectionné ». Elle reste active pour les pointages suivants : pratique pour enchaîner les arrivées du matin.</p>
        </DocSection>

        <DocSection letter="2" Icon={Users} eyebrow="Étape 2" title="Toucher l'employé" gradient={GRAD.blue}>
          <p className="text-[13.5px] text-ink-700 leading-relaxed">
            Recherchez par nom, prénom ou matricule (touche <Pill tone="accent">/</Pill> pour placer le
            curseur dans la recherche). <strong>Un clic sur la carte de l'employé enregistre
            immédiatement</strong> l'action choisie. Pendant l'enregistrement, la carte affiche un
            indicateur de chargement et les autres cartes sont temporairement désactivées.
          </p>
          <p className="text-[13.5px] text-ink-700 leading-relaxed">
            Une carte de confirmation apparaît 2,2 secondes : action, heure, photo/initiales, nom,
            matricule, poste et le bandeau <Pill tone="success">Pointage enregistré</Pill>.
          </p>
        </DocSection>

        <DocSection
          letter="3"
          Icon={Keyboard}
          eyebrow="Secours"
          title="Saisie manuelle par matricule"
          gradient={GRAD.ink}
          intro="Bloc repliable en bas de page (« Cliquer pour ouvrir »), utile si la liste ne charge pas ou pour aller très vite au clavier.">
          
          <FieldTable
            rows={[
            { field: 'Matricule', type: 'Texte', required: true, detail: <>Ex. <code className="inline">EMP-001</code>. Le bouton devient <Ui>Pointer · Arrivée</Ui> (ou l'action choisie).</> }]
            } />
          
        </DocSection>

        <Shortcuts
          items={[
          { keys: ['1'], action: 'Choisir Arrivée' },
          { keys: ['2'], action: 'Choisir Pause' },
          { keys: ['3'], action: 'Choisir Fin pause' },
          { keys: ['4'], action: 'Choisir Départ' },
          { keys: ['/'], action: 'Aller dans la recherche' }]
          } />
        

        <Messages
          items={[
          { tone: 'error', text: 'Matricule introuvable', when: 'Le matricule saisi ne correspond à aucun employé. Vérifiez la saisie (tirets, zéros).' },
          { tone: 'error', text: 'Erreur de pointage', when: 'Pointage refusé par le serveur (ex. action incohérente). Lisez le message détaillé et réessayez.' },
          { tone: 'error', text: 'Erreur de chargement', when: 'Liste des employés indisponible. Utilisez la saisie manuelle.' }]
          } />
        

        <Procedure
          title="Exemple : une journée type à l'accueil"
          steps={[
          <>08:00 — Appuyez sur <Pill tone="accent">1</Pill> (Arrivée). Chaque collaborateur qui arrive touche sa carte.</>,
          <>12:30 — Appuyez sur <Pill tone="accent">2</Pill> (Pause) ; les employés pointent leur départ en pause.</>,
          <>13:30 — Appuyez sur <Pill tone="accent">3</Pill> (Fin pause) pour la reprise.</>,
          <>17:00 — Appuyez sur <Pill tone="accent">4</Pill> (Départ).</>,
          <>Un employé ne se trouve pas dans la grille ? Ouvrez « Saisie manuelle par matricule », saisissez son matricule, cliquez <Ui>Pointer · Départ</Ui>.</>]
          }
          result="les heures d'arrivée et de départ du jour apparaissent sur le tableau de bord et alimentent la paie du mois." />
        

        <Callout variant="info" title="Mode veille" Icon={Moon}>
          <p>
            Après 5 minutes sans activité, la borne passe « En veille » (horloge plein écran). Touchez
            l'écran ou bougez la souris pour reprendre. La liste et les compteurs se rechargent toutes
            les 30 secondes et après chaque pointage.
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 19 — CALENDRIER & AGENDA
   ════════════════════════════════════════════════════════════════ */
export function Chapter19Calendrier() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-19">
        <SectionTitle
          step="19"
          eyebrow="Présence · Vue mensuelle"
          title="Le calendrier : présence et agenda RH"
          description="Une seule vue pour deux usages : la carte de chaleur du taux de présence jour par jour, et votre agenda RH (rendez-vous, entretiens, rappels, tâches, mémos)."
          Icon={CalendarDays}
          gradient={GRAD.violet} />
        

        <WhereToFind path={['Menu', 'Calendrier']} route="/app/calendrier" />

        <DocSection letter="A" Icon={Grid3x3} eyebrow="La grille" title="Lire le mois" gradient={GRAD.yellow}>
          <EnumList
            title="Ce que montre chaque case"
            columns={3}
            items={[
            { label: 'Couleur de fond', desc: 'Du blanc (0 %) au jaune doré (100 %) selon le taux de présence du jour.' },
            { label: 'Cercle doré', desc: 'Aujourd’hui.' },
            { label: 'Petit point', desc: 'Jour férié.' },
            { label: 'Hachures', desc: 'Week-end.' },
            { label: 'Pastilles', desc: '2 événements maximum (heure + titre), puis « +N autres ».' },
            { label: '% en bas', desc: 'Taux de présence, affiché si aucun événement.' }]
            } />
          
          <ActionTable
            rows={[
            { action: '‹ / ›', effect: 'Mois précédent / suivant.' },
            { action: "Aujourd'hui", effect: 'Revient au mois courant et sélectionne le jour.' },
            { action: 'Clic sur un jour', effect: <>Ouvre le panneau <strong>Détail du jour</strong> à droite : date, « Taux de présence X % », agenda.</> },
            { action: 'Nouvel événement', effect: 'Ouvre l’éditeur d’événement (section B).' }]
            } />
          
          <p className="text-[13px] text-ink-600">L'indicateur <strong>Événements</strong> en tête compte les événements du mois. La semaine commence le lundi.</p>
        </DocSection>

        <DocSection
          letter="B"
          Icon={CalendarPlus}
          eyebrow="Éditeur"
          title="Créer ou modifier un événement"
          gradient={GRAD.blue}
          intro={<>Panneau latéral « Créer un événement » / « Modifier l'événement ». Les champs s'adaptent au type choisi (« Champs adaptés au type … »).</>}>
          
          <EnumList
            title="Les 10 types d'événements"
            columns={2}
            items={[
            { label: 'Agenda · Rendez-vous', desc: 'Heure, journée entière, lieu, détails.' },
            { label: 'Agenda · Entretien RH', desc: 'Heure, lieu, « Sujet de l’entretien ».' },
            { label: 'Agenda · Entretien IA', desc: 'Heure, « Critères / contexte ».' },
            { label: 'Agenda · Appel', desc: 'Heure, « Sujet de l’appel ».' },
            { label: 'Agenda · Visio', desc: 'Heure, lieu / lien, « Ordre du jour ».' },
            { label: 'Notes · Rappel', desc: 'Une seule heure (« Heure »), description.' },
            { label: 'Notes · Mémo', desc: '« Contenu du mémo » obligatoire, sans heure.' },
            { label: 'Notes · Note', desc: 'Contenu + priorité.' },
            { label: 'Notes · Tâche', desc: 'Journée entière ou heure, description, priorité.' },
            { label: 'Notes · Autre', desc: 'Heure, journée entière, lieu, description.' }]
            } />
          
          <FieldTable
            rows={[
            { field: 'Titre', type: 'Texte', required: true, detail: 'Le bouton d’enregistrement reste grisé tant qu’il est vide.' },
            { field: 'Date', type: 'Date', required: true, detail: 'Jour de l’événement.' },
            { field: 'Toute la journée', type: 'Case à cocher', detail: 'Masque les heures (types qui le permettent).' },
            { field: 'Début / Fin', type: 'Heure', detail: 'Pour un Rappel, un seul champ « Heure ».' },
            { field: 'Lieu', type: 'Texte', detail: 'Adresse, salle, lien visio…' },
            { field: 'Description', type: 'Texte long', detail: 'Libellé selon le type (Détails, Sujet de l’entretien, Ordre du jour…). Obligatoire pour un Mémo.' },
            { field: 'Priorité', type: '3 boutons', detail: <><Pill tone="success">Basse</Pill> <Pill tone="accent">Normale</Pill> <Pill tone="danger">Haute</Pill> — Note et Tâche uniquement.</> },
            { field: 'Activer le rappel', type: 'Interrupteur', detail: 'Notification avant l’événement : 5 min, 15 min, 30 min (défaut), 1 h, 2 h, 1 jour.' }]
            } />
          
          <Callout variant="tip" title="Changer de type ne perd pas votre saisie" Icon={Bell}>
            <p>Les champs non pertinents pour le nouveau type sont simplement ignorés à l'enregistrement (ex. le lieu pour un Mémo).</p>
          </Callout>
        </DocSection>

        <ActionTable
          title="Gérer un événement depuis le Détail du jour"
          rows={[
          { action: 'Ajouter', effect: 'Crée un événement pré-daté sur le jour sélectionné.' },
          { action: 'Éditer (crayon)', effect: 'Visible au survol de la ligne. Rouvre l’éditeur.' },
          { action: 'Supprimer (corbeille)', effect: 'Demande « Supprimer cet événement ? » puis supprime.', danger: true }]
          } />
        
        <p className="text-[13px] text-ink-600">
          Un événement passé est marqué <Pill tone="danger">Expiré</Pill> et son titre est barré. Un
          événement avec rappel affiche une cloche et le délai (ex. « 30m »).
        </p>

        <Procedure
          title="Exemple : planifier un entretien annuel avec rappel"
          steps={[
          <>Cliquez le jour voulu, puis <Ui>Ajouter</Ui> dans le Détail du jour.</>,
          <>Choisissez le type <strong>Entretien RH</strong>.</>,
          <>Titre : « Entretien annuel — Service comptable ». Début 10:00, Fin 11:00, Lieu « Salle Baobab ».</>,
          <>Sujet de l'entretien : objectifs atteints, axes d'amélioration, formation.</>,
          <>Activez le rappel et choisissez <Pill tone="accent">1 jour</Pill>, puis <Ui>Créer l'événement</Ui>.</>]
          }
          result="« Événement créé » ; l'entretien apparaît dans la grille, dans la veilleuse du tableau de bord, et vous êtes notifié la veille." />
        

        <Messages
          items={[
          { tone: 'success', text: 'Événement créé', when: 'Création réussie.' },
          { tone: 'success', text: 'Événement mis à jour', when: 'Modification réussie.' },
          { tone: 'success', text: 'Supprimé', when: 'Suppression réussie.' },
          { tone: 'error', text: 'Erreur sauvegarde', when: 'Échec d’enregistrement, réessayez.' },
          { tone: 'error', text: 'Calendrier indisponible', when: 'Taux de présence non chargés. Rechargez la page.' },
          { tone: 'error', text: 'Événements indisponibles', when: 'Agenda non chargé.' }]
          } />
        
      </ChapterShell>
    </div>);

}