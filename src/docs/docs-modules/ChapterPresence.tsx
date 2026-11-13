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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 18 — POINTAGE (station de badgeage temps réel)
   ════════════════════════════════════════════════════════════════ */
export function Chapter18Pointage() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-18">
        <SectionTitle
          step="18"
          eyebrow={tt("Station de badgeage · Temps réel")}
          title={tt("Pointer les arrivées, pauses et départs")}
          description={tt("Une interface de borne pensée pour l'accueil ou un poste partagé : on choisit l'action, on touche l'employé, c'est enregistré. Deux gestes, une confirmation visuelle, aucun formulaire.")}
          Icon={Fingerprint}
          gradient={GRAD.green} />
        

        <WhereToFind path={['Menu', 'Pointage']} route="/app/pointage" />

        <div className="doc-prose">
          <p>{tt("L'en-tête affiche « Pointage temps réel », le rappel du geste")}{" "}<em>{tt("« 1. Choisis l'action · 2. Sélectionne l'employé »")}</em>{" "}{tt("et une horloge à la seconde. Les pointages alimentent la présence du tableau de bord, le calendrier de présence et le moteur de paie (heures travaillées, heures supplémentaires).")}</p>
        </div>

        <KpiDoc
          items={[
          { label: tt("Effectif"), desc: tt("Total des employés.") },
          { label: tt("En service"), desc: tt("Arrivée pointée, pas de pause en cours.") },
          { label: tt("En pause"), desc: tt("Pause commencée, non terminée.") },
          { label: tt("Absents"), desc: tt("Aucun pointage aujourd’hui.") }]
          } />
        

        <DocSection letter="1" Icon={MousePointerClick} eyebrow={tt("Étape 1")} title={tt("Choisir l'action")} gradient={GRAD.yellow}>
          <EnumList
            title={tt("Les 4 actions (touches 1 à 4)")}
            columns={4}
            items={[
            { label: tt("Arrivée"), tone: 'success', desc: tt("Touche 1 — « Entrée du jour ».") },
            { label: tt("Pause"), tone: 'warning', desc: tt("Touche 2 — « Début de pause ».") },
            { label: tt("Fin pause"), tone: 'info', desc: tt("Touche 3 — « Reprise du travail ».") },
            { label: tt("Départ"), tone: 'danger', desc: tt("Touche 4 — « Sortie du jour ».") }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("L'action active affiche le badge « Sélectionné ». Elle reste active pour les pointages suivants : pratique pour enchaîner les arrivées du matin.")}</p>
        </DocSection>

        <DocSection letter="2" Icon={Users} eyebrow={tt("Étape 2")} title={tt("Toucher l'employé")} gradient={GRAD.blue}>
          <p className="text-[13.5px] text-ink-700 leading-relaxed">{tt("Recherchez par nom, prénom ou matricule (touche")}{" "}<Pill tone="accent">/</Pill>{" "}{tt("pour placer le curseur dans la recherche).")}{" "}<strong>{tt("Un clic sur la carte de l'employé enregistre immédiatement")}</strong>{" "}{tt("l'action choisie. Pendant l'enregistrement, la carte affiche un indicateur de chargement et les autres cartes sont temporairement désactivées.")}</p>
          <p className="text-[13.5px] text-ink-700 leading-relaxed">{tt("Une carte de confirmation apparaît 2,2 secondes : action, heure, photo/initiales, nom, matricule, poste et le bandeau")}{" "}<Pill tone="success">{tt("Pointage enregistré")}</Pill>.
          </p>
        </DocSection>

        <DocSection
          letter="3"
          Icon={Keyboard}
          eyebrow={tt("Secours")}
          title={tt("Saisie manuelle par matricule")}
          gradient={GRAD.ink}
          intro="Bloc repliable en bas de page (« Cliquer pour ouvrir »), utile si la liste ne charge pas ou pour aller très vite au clavier.">
          
          <FieldTable
            rows={[
            { field: 'Matricule', type: 'Texte', required: true, detail: <>{tt("Ex.")}{" "}<code className="inline">EMP-001</code>{tt(". Le bouton devient")}{" "}<Ui>{tt("Pointer · Arrivée")}</Ui>{" "}{tt("(ou l'action choisie).")}</> }]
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
          { tone: 'error', text: tt("Matricule introuvable"), when: 'Le matricule saisi ne correspond à aucun employé. Vérifiez la saisie (tirets, zéros).' },
          { tone: 'error', text: tt("Erreur de pointage"), when: 'Pointage refusé par le serveur (ex. action incohérente). Lisez le message détaillé et réessayez.' },
          { tone: 'error', text: tt("Erreur de chargement"), when: 'Liste des employés indisponible. Utilisez la saisie manuelle.' }]
          } />
        

        <Procedure
          title={tt("Exemple : une journée type à l'accueil")}
          steps={[
          <>{tt("08:00 — Appuyez sur")}{" "}<Pill tone="accent">1</Pill>{" "}{tt("(Arrivée). Chaque collaborateur qui arrive touche sa carte.")}</>,
          <>{tt("12:30 — Appuyez sur")}{" "}<Pill tone="accent">2</Pill>{" "}{tt("(Pause) ; les employés pointent leur départ en pause.")}</>,
          <>{tt("13:30 — Appuyez sur")}{" "}<Pill tone="accent">3</Pill>{" "}{tt("(Fin pause) pour la reprise.")}</>,
          <>{tt("17:00 — Appuyez sur")}{" "}<Pill tone="accent">4</Pill>{" "}{tt("(Départ).")}</>,
          <>{tt("Un employé ne se trouve pas dans la grille ? Ouvrez « Saisie manuelle par matricule », saisissez son matricule, cliquez")}{" "}<Ui>{tt("Pointer · Départ")}</Ui>.</>]
          }
          result="les heures d'arrivée et de départ du jour apparaissent sur le tableau de bord et alimentent la paie du mois." />
        

        <Callout variant="info" title={tt("Mode veille")} Icon={Moon}>
          <p>{tt("Après 5 minutes sans activité, la borne passe « En veille » (horloge plein écran). Touchez l'écran ou bougez la souris pour reprendre. La liste et les compteurs se rechargent toutes les 30 secondes et après chaque pointage.")}</p>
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
          eyebrow={tt("Présence · Vue mensuelle")}
          title={tt("Le calendrier : présence et agenda RH")}
          description={tt("Une seule vue pour deux usages : la carte de chaleur du taux de présence jour par jour, et votre agenda RH (rendez-vous, entretiens, rappels, tâches, mémos).")}
          Icon={CalendarDays}
          gradient={GRAD.violet} />
        

        <WhereToFind path={['Menu', 'Calendrier']} route="/app/calendrier" />

        <DocSection letter="A" Icon={Grid3x3} eyebrow={tt("La grille")} title={tt("Lire le mois")} gradient={GRAD.yellow}>
          <EnumList
            title={tt("Ce que montre chaque case")}
            columns={3}
            items={[
            { label: tt("Couleur de fond"), desc: tt("Du blanc (0 %) au jaune doré (100 %) selon le taux de présence du jour.") },
            { label: tt("Cercle doré"), desc: tt("Aujourd’hui.") },
            { label: tt("Petit point"), desc: tt("Jour férié.") },
            { label: tt("Hachures"), desc: tt("Week-end.") },
            { label: tt("Pastilles"), desc: tt("2 événements maximum (heure + titre), puis « +N autres ».") },
            { label: tt("% en bas"), desc: tt("Taux de présence, affiché si aucun événement.") }]
            } />
          
          <ActionTable
            rows={[
            { action: '‹ / ›', effect: 'Mois précédent / suivant.' },
            { action: "Aujourd'hui", effect: 'Revient au mois courant et sélectionne le jour.' },
            { action: 'Clic sur un jour', effect: <>{tt("Ouvre le panneau")}{" "}<strong>{tt("Détail du jour")}</strong>{" "}{tt("à droite : date, « Taux de présence X % », agenda.")}</> },
            { action: 'Nouvel événement', effect: 'Ouvre l’éditeur d’événement (section B).' }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("L'indicateur")}{" "}<strong>{tt("Événements")}</strong>{" "}{tt("en tête compte les événements du mois. La semaine commence le lundi.")}</p>
        </DocSection>

        <DocSection
          letter="B"
          Icon={CalendarPlus}
          eyebrow={tt("Éditeur")}
          title={tt("Créer ou modifier un événement")}
          gradient={GRAD.blue}
          intro={<>{tt("Panneau latéral « Créer un événement » / « Modifier l'événement ». Les champs s'adaptent au type choisi (« Champs adaptés au type … »).")}</>}>
          
          <EnumList
            title={tt("Les 10 types d'événements")}
            columns={2}
            items={[
            { label: tt("Agenda · Rendez-vous"), desc: tt("Heure, journée entière, lieu, détails.") },
            { label: tt("Agenda · Entretien RH"), desc: tt("Heure, lieu, « Sujet de l’entretien ».") },
            { label: tt("Agenda · Entretien IA"), desc: tt("Heure, « Critères / contexte ».") },
            { label: tt("Agenda · Appel"), desc: tt("Heure, « Sujet de l’appel ».") },
            { label: tt("Agenda · Visio"), desc: tt("Heure, lieu / lien, « Ordre du jour ».") },
            { label: tt("Notes · Rappel"), desc: tt("Une seule heure (« Heure »), description.") },
            { label: tt("Notes · Mémo"), desc: tt("« Contenu du mémo » obligatoire, sans heure.") },
            { label: tt("Notes · Note"), desc: tt("Contenu + priorité.") },
            { label: tt("Notes · Tâche"), desc: tt("Journée entière ou heure, description, priorité.") },
            { label: tt("Notes · Autre"), desc: tt("Heure, journée entière, lieu, description.") }]
            } />
          
          <FieldTable
            rows={[
            { field: 'Titre', type: 'Texte', required: true, detail: 'Le bouton d’enregistrement reste grisé tant qu’il est vide.' },
            { field: 'Date', type: 'Date', required: true, detail: 'Jour de l’événement.' },
            { field: 'Toute la journée', type: 'Case à cocher', detail: 'Masque les heures (types qui le permettent).' },
            { field: 'Début / Fin', type: 'Heure', detail: 'Pour un Rappel, un seul champ « Heure ».' },
            { field: 'Lieu', type: 'Texte', detail: 'Adresse, salle, lien visio…' },
            { field: 'Description', type: 'Texte long', detail: 'Libellé selon le type (Détails, Sujet de l’entretien, Ordre du jour…). Obligatoire pour un Mémo.' },
            { field: 'Priorité', type: '3 boutons', detail: <><Pill tone="success">{tt("Basse")}</Pill> <Pill tone="accent">{tt("Normale")}</Pill> <Pill tone="danger">{tt("Haute")}</Pill>{" "}{tt("— Note et Tâche uniquement.")}</> },
            { field: 'Activer le rappel', type: 'Interrupteur', detail: 'Notification avant l’événement : 5 min, 15 min, 30 min (défaut), 1 h, 2 h, 1 jour.' }]
            } />
          
          <Callout variant="tip" title={tt("Changer de type ne perd pas votre saisie")} Icon={Bell}>
            <p>{tt("Les champs non pertinents pour le nouveau type sont simplement ignorés à l'enregistrement (ex. le lieu pour un Mémo).")}</p>
          </Callout>
        </DocSection>

        <ActionTable
          title={tt("Gérer un événement depuis le Détail du jour")}
          rows={[
          { action: 'Ajouter', effect: 'Crée un événement pré-daté sur le jour sélectionné.' },
          { action: 'Éditer (crayon)', effect: 'Visible au survol de la ligne. Rouvre l’éditeur.' },
          { action: 'Supprimer (corbeille)', effect: 'Demande « Supprimer cet événement ? » puis supprime.', danger: true }]
          } />
        
        <p className="text-[13px] text-ink-600">{tt("Un événement passé est marqué")}{" "}<Pill tone="danger">{tt("Expiré")}</Pill>{" "}{tt("et son titre est barré. Un événement avec rappel affiche une cloche et le délai (ex. « 30m »).")}</p>

        <Procedure
          title={tt("Exemple : planifier un entretien annuel avec rappel")}
          steps={[
          <>{tt("Cliquez le jour voulu, puis")}{" "}<Ui>{tt("Ajouter")}</Ui>{" "}{tt("dans le Détail du jour.")}</>,
          <>{tt("Choisissez le type")}{" "}<strong>{tt("Entretien RH")}</strong>.</>,
          <>{tt("Titre : « Entretien annuel — Service comptable ». Début 10:00, Fin 11:00, Lieu « Salle Baobab ».")}</>,
          <>{tt("Sujet de l'entretien : objectifs atteints, axes d'amélioration, formation.")}</>,
          <>{tt("Activez le rappel et choisissez")}{" "}<Pill tone="accent">{tt("1 jour")}</Pill>{tt(", puis")}{" "}<Ui>{tt("Créer l'événement")}</Ui>.</>]
          }
          result="« Événement créé » ; l'entretien apparaît dans la grille, dans la veilleuse du tableau de bord, et vous êtes notifié la veille." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Événement créé"), when: 'Création réussie.' },
          { tone: 'success', text: tt("Événement mis à jour"), when: 'Modification réussie.' },
          { tone: 'success', text: tt("Supprimé"), when: 'Suppression réussie.' },
          { tone: 'error', text: tt("Erreur sauvegarde"), when: 'Échec d’enregistrement, réessayez.' },
          { tone: 'error', text: tt("Calendrier indisponible"), when: 'Taux de présence non chargés. Rechargez la page.' },
          { tone: 'error', text: tt("Événements indisponibles"), when: 'Agenda non chargé.' }]
          } />
        
      </ChapterShell>
    </div>);

}