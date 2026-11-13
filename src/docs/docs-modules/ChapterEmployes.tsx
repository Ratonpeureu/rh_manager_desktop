import React from 'react';
import {
  Users,
  UserPlus,
  Wallet,
  CreditCard,
  Paperclip,
  Contact,
  BookUser,
  FileWarning,
  Gavel,
  Activity,
  Megaphone,
  Power,
  ListChecks } from
'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill, KV } from '@/components/ui/Primitives';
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
   CHAPITRE 20 — EMPLOYÉS : MODULE, CRÉATION & ÉDITION DE FICHE
   ════════════════════════════════════════════════════════════════ */
export function Chapter20Employes() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-20">
        <SectionTitle
          step="20"
          eyebrow={tt("Le cœur du SIRH")}
          title={tt("Gérer vos employés : créer et tenir à jour chaque fiche")}
          description={tt("La fiche employé alimente tout le reste : paie, pointage, congés, badges, messagerie, gouvernance IT. Ce chapitre décrit le module Employés, puis le formulaire de fiche section par section.")}
          Icon={Users}
          gradient={GRAD.blue} />
        

        <WhereToFind path={['Menu', 'Employés']} route="/app/employes" />

        <TabsOverview
          title={tt("Les 5 onglets du module Employés")}
          tabs={[
          { name: 'Employés', Icon: Users, desc: tt("Liste des collaborateurs, recherche, accès aux fiches et bouton de création.") },
          { name: 'Planning', Icon: FileWarning, desc: tt("Horaires et organisation hebdomadaire des équipes.") },
          { name: 'Sanctions', Icon: Gavel, desc: tt("Raccourci vers les sanctions des employés (détail au chapitre 26).") },
          { name: 'Suivi travail', Icon: Activity, desc: tt("Suivi du temps et de l’activité au poste.") },
          { name: 'Notes de service', Icon: Megaphone, desc: tt("Diffusion des notes internes aux collaborateurs.") }]
          } />
        

        <div className="doc-prose">
          <p>{tt("La même page sert à")}{" "}<strong>{tt("créer")}</strong>{" "}{tt("(titre « Nouvel employé », mention « Création de fiche ») et à")}{" "}<strong>modifier</strong>{" "}{tt("(titre = nom de l'employé). Le formulaire est découpé en 12 sections numérotées affichées les unes sous les autres. En haut :")}{" "}<Ui>{tt("Annuler")}</Ui>{" "}{tt("(retour à la liste) et")}{" "}<Ui>{tt("Créer la fiche")}</Ui> / <Ui>{tt("Enregistrer les modifications")}</Ui>.
          </p>
        </div>

        <ActionTable
          title={tt("Actions de l'en-tête (en modification uniquement)")}
          rows={[
          { action: 'Photo (icône appareil)', effect: '« Ajouter une photo » / « Changer la photo » de profil.' },
          { action: 'Badge', effect: 'Ouvre le designer de badges sur cet employé (chapitre 22).' },
          { action: 'Désactiver / Activer', effect: <>{tt("Bascule le statut")}{" "}<Pill tone="success">{tt("Actif")}</Pill> / <Pill tone="danger">{tt("Inactif")}</Pill>{tt(". Un employé inactif n'est plus pointé ni payé, mais son historique est conservé.")}</> },
          { action: 'Supprimer', effect: 'Supprime définitivement la fiche. Préférez Désactiver pour un départ.', danger: true }]
          } />
        

        <DocSection letter="1" Icon={UserPlus} eyebrow={tt("Identité")} title={tt("Informations générales")} gradient={GRAD.yellow}>
          <FieldTable
            rows={[
            { field: 'Prénom', type: 'Texte', required: true, detail: '« Prénom et nom obligatoires » si vide.' },
            { field: 'Nom', type: 'Texte', required: true, detail: '' },
            { field: 'Poste', type: 'Texte', detail: 'Intitulé du poste (utilisé par les règles de paie et les badges).' },
            { field: 'Département', type: 'Liste', detail: 'Département de rattachement (ventilations de la masse salariale, annuaire).' },
            { field: 'Type de contrat', type: 'Liste', detail: 'CDI, CDD, Stage, Freelance, Intérim.' },
            { field: 'Durée du contrat', type: 'Texte', detail: 'Ex. « 12 mois » pour un CDD. Sert aux alertes de fin de contrat.' },
            { field: "Date d'embauche", type: 'Date', detail: 'Base du calcul de l’ancienneté.' },
            { field: "Fin période d'essai", type: 'Date', detail: 'Date de fin de l’essai.' },
            { field: 'Mode de travail', type: 'Liste', detail: 'Présentiel, Télétravail, Hybride.' },
            { field: 'Contrat signé', type: 'Oui / Non', detail: 'Suivi administratif.' }]
            } />
          
        </DocSection>

        <DocSection letter="2" Icon={Wallet} eyebrow={tt("Rémunération & horaires")} title={tt("Salaire, horaires de référence, régime")} gradient={GRAD.green}>
          <FieldTable
            title={tt("Section 2 — Salaire & mode de calcul")}
            rows={[
            { field: 'Mode de salaire', type: 'Liste', detail: 'Fixe mensuel ou Horaire.' },
            { field: 'Salaire', type: 'Montant FCFA', detail: 'Brut mensuel.' },
            { field: 'Taux horaire', type: 'FCFA / heure', required: true, detail: 'Visible et obligatoire en mode Horaire : « Taux horaire requis pour le mode horaire ».' },
            { field: 'Horaire affiché', type: 'Texte', detail: 'Ex. « 08h00 – 17h00 ».' }]
            } />
          
          <FieldTable
            title={tt("Section 3 — Horaires de référence")}
            rows={[
            { field: 'Arrivée / Pause / Départ', type: 'Heures', detail: 'Horaires théoriques comparés aux pointages (retards, heures sup).' },
            { field: 'Durée pause (min)', type: 'Nombre', detail: 'Durée normale de pause.' },
            { field: 'Jours off', type: 'Texte', detail: 'Ex. « Sam, Dim ».' },
            { field: 'Droit aux congés', type: 'Texte', detail: 'Ex. « 30 jours/an ».' }]
            } />
          
          <p className="text-[13px] text-ink-600">
            <strong>{tt("Section 4 — Régime de paiement")}</strong>{" "}{tt(": liste « Régime appliqué » (par défaut : « — Régime par défaut — »).")}{" "}<Ui>{tt("Nouveau")}</Ui>{" "}{tt("ouvre la gestion des régimes,")}{" "}<Ui>{tt("Gérer")}</Ui>{" "}{tt("ouvre le régime choisi (chapitre 05).")}</p>
        </DocSection>

        <DocSection letter="5" Icon={CreditCard} eyebrow={tt("Paiement")} title={tt("Moyen de paiement")} gradient={GRAD.gold} intro="Choisissez le mode principal ; seuls les champs correspondants s'affichent. Toutes ces données sont chiffrées.">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="panel p-4">
              <div className="label-micro mb-2">{tt("Virement")}</div>
              <KV label={tt("Banque")} value="Nom" />
              <KV label={tt("Code banque / agence")} value="Codes" />
              <KV label={tt("Numéro de compte")} value="Chiffré" bold />
              <KV label={tt("Clé RIB")} value="2 chiffres" />
              <KV label={tt("Intitulé du compte")} value="Titulaire" />
            </div>
            <div className="panel p-4">
              <div className="label-micro mb-2">{tt("Mobile Money")}</div>
              <KV label={tt("Opérateur")} value="Wave, Orange Money, Free Money, Wizall" />
              <KV label={tt("Numéro Mobile Money")} value="Chiffré" bold />
              <KV label={tt("Titulaire du compte")} value="Nom" />
            </div>
            <div className="panel p-4">
              <div className="label-micro mb-2">{tt("Espèces")}</div>
              <KV label={tt("Adresse de remise")} value="Lieu de remise" />
            </div>
          </div>
        </DocSection>

        <DocSection letter="6" Icon={Contact} eyebrow={tt("Coordonnées & évaluation")} title={tt("Sections 6 à 9")} gradient={GRAD.violet}>
          <FieldTable
            rows={[
            { field: 'Contact & état civil', type: 'Section 6', detail: 'Téléphone, Email, Adresse, Date et lieu de naissance, Nationalité.' },
            { field: "Pièce d'identité", type: 'Section 7', detail: 'Type (CNI, Passeport, Carte de séjour, Permis de conduire), numéro, date d’expiration — déclenche l’alerte « Document expiré ».' },
            { field: "Contact d'urgence", type: 'Section 8', detail: 'Nom complet, téléphone, lien de parenté (« Père, conjoint… »).' },
            { field: 'Évaluation & KPI', type: 'Section 9', detail: 'Score d’évaluation 0 à 5, KPI mensuel « Objectifs atteints / Non atteint ». Masquée à la création. Utilisé par les règles de paie (prime de performance) et de notification.' }]
            } />
          
        </DocSection>

        <DocSection letter="10" Icon={Paperclip} eyebrow={tt("Pièces")} title={tt("Photos, documents, champs personnalisés")} gradient={GRAD.orange}>
          <ActionTable
            rows={[
            { action: 'Sélectionner des photos', effect: 'À la création : les photos sont mises en attente puis envoyées avec la fiche.' },
            { action: 'Ajouter des photos', effect: 'En modification : envoi immédiat. Chaque photo peut être téléchargée ou supprimée.' },
            { action: 'Ajouter un document', effect: 'Contrat, diplôme, attestation… En modification : Télécharger, Remplacer, Supprimer.' },
            { action: 'Ajouter un champ', effect: 'Ajoute une paire Clé / Valeur (ex. « Matricule interne » = « RH-2026-041 »).' },
            { action: 'Enregistrer les champs', effect: 'Sauvegarde les champs personnalisés (en modification uniquement).' }]
            } />
          
        </DocSection>

        <Procedure
          title={tt("Exemple : créer un CDD payé par Wave")}
          steps={[
          <>{tt("Onglet")}{" "}<Ui>{tt("Employés")}</Ui>{" "}{tt("→ bouton de création. La page « Nouvel employé » s'ouvre.")}</>,
          <>{tt("Section 1 : Prénom, Nom, Poste « Assistante comptable », Département, Type de contrat")}{" "}<strong>{tt("CDD")}</strong>{tt(", Durée « 12 mois », date d'embauche.")}</>,
          <>{tt("Section 2 : Mode")}{" "}<strong>{tt("Fixe mensuel")}</strong>{tt(", salaire brut. Section 3 : Arrivée 08:00, Pause 13:00, Durée 60, Départ 17:00, Jours off « Sam, Dim ».")}</>,
          <>{tt("Section 4 : laissez « Régime par défaut » ou choisissez le régime adapté.")}</>,
          <>{tt("Section 5 : cliquez")}{" "}<Ui>{tt("Mobile Money")}</Ui>{tt(", opérateur")}{" "}<strong>{tt("Wave")}</strong>{tt(", numéro et titulaire.")}</>,
          <>{tt("Sections 6 à 8 : coordonnées, CNI et contact d'urgence. Section 11 : joignez le contrat signé.")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Créer la fiche")}</Ui>.</>]
          }
          result="l'employé apparaît dans la liste, peut pointer, recevoir des emails internes et sera inclus dans la prochaine paie." />
        

        <Messages
          items={[
          { tone: 'error', text: tt("Prénom et nom obligatoires"), when: 'Champs d’identité vides.' },
          { tone: 'error', text: tt("Taux horaire requis pour le mode horaire"), when: 'Mode Horaire sans taux.' },
          { tone: 'success', text: tt("Document ajouté"), when: 'Également « Document remplacé » / « Document supprimé ».' },
          { tone: 'success', text: tt("Photo ajoutée"), when: 'Également « Photo supprimée ».' },
          { tone: 'success', text: tt("Champs personnalisés enregistrés"), when: 'Sauvegarde des paires clé/valeur.' }]
          } />
        

        <Callout variant="warning" title={tt("Départ d'un employé : désactiver, pas supprimer")} Icon={Power}>
          <p>{tt("Pour un départ, utilisez")}{" "}<Ui>{tt("Désactiver")}</Ui>{tt(", puis lancez la checklist d'offboarding (chapitre 37) pour révoquer ses accès et récupérer son matériel. La suppression efface l'historique.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 21 — FICHE DÉTAILLÉE & RÉPERTOIRE
   ════════════════════════════════════════════════════════════════ */
export function Chapter21FicheRepertoire() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-21">
        <SectionTitle
          step="21"
          eyebrow={tt("Consulter")}
          title={tt("La fiche détaillée et l'annuaire")}
          description={tt("Deux vues de lecture : la fiche complète d'un employé (13 sections, sans modification possible) et le répertoire, annuaire de l'entreprise regroupé par département.")}
          Icon={BookUser}
          gradient={GRAD.indigo} />
        

        <WhereToFind path={['Employés', 'Clic sur un employé']} route="/app/employes/:id" />

        <div className="doc-prose">
          <p>{tt("L'en-tête affiche la photo (ou les initiales), un point")}{" "}<Pill tone="success">{tt("Actif")}</Pill> /{' '}
            <Pill tone="danger">{tt("Inactif")}</Pill>{tt(", l'identifiant court, le poste et le département. Deux boutons :")}{" "}<Ui>{tt("Badge")}</Ui> et <Ui>{tt("Modifier la fiche")}</Ui>{tt(". Les valeurs vides s'affichent « — », les booléens « Oui » / « Non ».")}</p>
        </div>

        <EnumList
          title={tt("Les 13 sections de la fiche")}
          columns={3}
          items={[
          { label: tt("1. Informations générales"), desc: tt("Identité, contrat, essai, mode de travail.") },
          { label: tt("2. Salaire & mode de calcul"), desc: tt("Mode, salaire, taux horaire.") },
          { label: tt("3. Horaires de référence"), desc: tt("Arrivée, pause, départ, jours off, congés.") },
          { label: tt("4. Régime de paiement"), desc: tt("Régime appliqué ou « Aucun régime ».") },
          { label: tt("5. Moyen de paiement"), desc: tt("Données de paiement.") },
          { label: tt("6. Contact & état civil"), desc: tt("Coordonnées et naissance.") },
          { label: tt("7. Pièce d'identité"), desc: tt("Type, numéro, expiration.") },
          { label: tt("8. Contact d'urgence"), desc: tt("Nom, téléphone, lien.") },
          { label: tt("9. Évaluation & KPI"), desc: tt("Score et objectifs.") },
          { label: tt("10. Photos"), desc: tt("Galerie avec « Télécharger ».") },
          { label: tt("11. Documents"), desc: tt("Liste téléchargeable.") },
          { label: tt("12. Champs personnalisés"), desc: tt("Données complémentaires.") },
          { label: tt("13. Données système"), desc: tt("Matricule, statut du jour, heures d’arrivée/départ, email interne, date de création.") }]
          } />
        

        <DocSection letter="R" Icon={ListChecks} eyebrow={tt("Répertoire")} title={tt("L'annuaire de l'entreprise")} gradient={GRAD.yellow} intro="Liste à gauche, fiche contact à droite.">
          <WhereToFind path={['Menu', 'Répertoire']} />
          <ActionTable
            rows={[
            { action: 'Tous / Actifs / Inactifs', effect: 'Filtre par statut, avec compteurs.' },
            { action: 'Recherche', effect: 'Nom, poste, département, email, téléphone…' },
            { action: 'Clic sur un contact', effect: 'Affiche avatar, poste, département, statut, email (lien mailto), téléphone (lien tel), adresse.' },
            { action: 'Fiche complète', effect: 'Ouvre la fiche détaillée.' },
            { action: 'Badge', effect: 'Ouvre le designer de badges.' },
            { action: 'Réinitialiser', effect: 'Efface la recherche et le filtre.' }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("La liste est triée par ordre alphabétique et groupée par département (en-têtes fixes au défilement).")}</p>
        </DocSection>

        <Procedure
          title={tt("Exemple : appeler rapidement un collaborateur")}
          steps={[
          <>{tt("Ouvrez")}{" "}<em>{tt("Répertoire")}</em>{tt(", tapez les premières lettres du nom.")}</>,
          <>{tt("Cliquez le contact : sa fiche s'affiche à droite.")}</>,
          <>{tt("Cliquez le numéro de téléphone (ouvre l'application d'appel) ou l'email.")}</>]
          } />
        

        <Messages
          items={[
          { tone: 'error', text: tt("Identifiant employé introuvable."), when: 'Lien invalide ou employé supprimé. Repassez par « Tous les employés ».' },
          { tone: 'error', text: tt("Erreur lors du téléchargement."), when: 'Photo ou document indisponible, réessayez.' }]
          } />
        
      </ChapterShell>
    </div>);

}