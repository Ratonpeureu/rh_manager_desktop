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

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 20 — EMPLOYÉS : MODULE, CRÉATION & ÉDITION DE FICHE
   ════════════════════════════════════════════════════════════════ */
export function Chapter20Employes() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-20">
        <SectionTitle
          step="20"
          eyebrow="Le cœur du SIRH"
          title="Gérer vos employés : créer et tenir à jour chaque fiche"
          description="La fiche employé alimente tout le reste : paie, pointage, congés, badges, messagerie, gouvernance IT. Ce chapitre décrit le module Employés, puis le formulaire de fiche section par section."
          Icon={Users}
          gradient={GRAD.blue} />
        

        <WhereToFind path={['Menu', 'Employés']} route="/app/employes" />

        <TabsOverview
          title="Les 5 onglets du module Employés"
          tabs={[
          { name: 'Employés', Icon: Users, desc: 'Liste des collaborateurs, recherche, accès aux fiches et bouton de création.' },
          { name: 'Planning', Icon: FileWarning, desc: 'Horaires et organisation hebdomadaire des équipes.' },
          { name: 'Sanctions', Icon: Gavel, desc: 'Raccourci vers les sanctions des employés (détail au chapitre 26).' },
          { name: 'Suivi travail', Icon: Activity, desc: 'Suivi du temps et de l’activité au poste.' },
          { name: 'Notes de service', Icon: Megaphone, desc: 'Diffusion des notes internes aux collaborateurs.' }]
          } />
        

        <div className="doc-prose">
          <p>
            La même page sert à <strong>créer</strong> (titre « Nouvel employé », mention « Création de
            fiche ») et à <strong>modifier</strong> (titre = nom de l'employé). Le formulaire est découpé
            en 12 sections numérotées affichées les unes sous les autres. En haut : <Ui>Annuler</Ui>{' '}
            (retour à la liste) et <Ui>Créer la fiche</Ui> / <Ui>Enregistrer les modifications</Ui>.
          </p>
        </div>

        <ActionTable
          title="Actions de l'en-tête (en modification uniquement)"
          rows={[
          { action: 'Photo (icône appareil)', effect: '« Ajouter une photo » / « Changer la photo » de profil.' },
          { action: 'Badge', effect: 'Ouvre le designer de badges sur cet employé (chapitre 22).' },
          { action: 'Désactiver / Activer', effect: <>Bascule le statut <Pill tone="success">Actif</Pill> / <Pill tone="danger">Inactif</Pill>. Un employé inactif n'est plus pointé ni payé, mais son historique est conservé.</> },
          { action: 'Supprimer', effect: 'Supprime définitivement la fiche. Préférez Désactiver pour un départ.', danger: true }]
          } />
        

        <DocSection letter="1" Icon={UserPlus} eyebrow="Identité" title="Informations générales" gradient={GRAD.yellow}>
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

        <DocSection letter="2" Icon={Wallet} eyebrow="Rémunération & horaires" title="Salaire, horaires de référence, régime" gradient={GRAD.green}>
          <FieldTable
            title="Section 2 — Salaire & mode de calcul"
            rows={[
            { field: 'Mode de salaire', type: 'Liste', detail: 'Fixe mensuel ou Horaire.' },
            { field: 'Salaire', type: 'Montant FCFA', detail: 'Brut mensuel.' },
            { field: 'Taux horaire', type: 'FCFA / heure', required: true, detail: 'Visible et obligatoire en mode Horaire : « Taux horaire requis pour le mode horaire ».' },
            { field: 'Horaire affiché', type: 'Texte', detail: 'Ex. « 08h00 – 17h00 ».' }]
            } />
          
          <FieldTable
            title="Section 3 — Horaires de référence"
            rows={[
            { field: 'Arrivée / Pause / Départ', type: 'Heures', detail: 'Horaires théoriques comparés aux pointages (retards, heures sup).' },
            { field: 'Durée pause (min)', type: 'Nombre', detail: 'Durée normale de pause.' },
            { field: 'Jours off', type: 'Texte', detail: 'Ex. « Sam, Dim ».' },
            { field: 'Droit aux congés', type: 'Texte', detail: 'Ex. « 30 jours/an ».' }]
            } />
          
          <p className="text-[13px] text-ink-600">
            <strong>Section 4 — Régime de paiement</strong> : liste « Régime appliqué » (par défaut :
            « — Régime par défaut — »). <Ui>Nouveau</Ui> ouvre la gestion des régimes, <Ui>Gérer</Ui> ouvre
            le régime choisi (chapitre 05).
          </p>
        </DocSection>

        <DocSection letter="5" Icon={CreditCard} eyebrow="Paiement" title="Moyen de paiement" gradient={GRAD.gold} intro="Choisissez le mode principal ; seuls les champs correspondants s'affichent. Toutes ces données sont chiffrées.">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="panel p-4">
              <div className="label-micro mb-2">Virement</div>
              <KV label="Banque" value="Nom" />
              <KV label="Code banque / agence" value="Codes" />
              <KV label="Numéro de compte" value="Chiffré" bold />
              <KV label="Clé RIB" value="2 chiffres" />
              <KV label="Intitulé du compte" value="Titulaire" />
            </div>
            <div className="panel p-4">
              <div className="label-micro mb-2">Mobile Money</div>
              <KV label="Opérateur" value="Wave, Orange Money, Free Money, Wizall" />
              <KV label="Numéro Mobile Money" value="Chiffré" bold />
              <KV label="Titulaire du compte" value="Nom" />
            </div>
            <div className="panel p-4">
              <div className="label-micro mb-2">Espèces</div>
              <KV label="Adresse de remise" value="Lieu de remise" />
            </div>
          </div>
        </DocSection>

        <DocSection letter="6" Icon={Contact} eyebrow="Coordonnées & évaluation" title="Sections 6 à 9" gradient={GRAD.violet}>
          <FieldTable
            rows={[
            { field: 'Contact & état civil', type: 'Section 6', detail: 'Téléphone, Email, Adresse, Date et lieu de naissance, Nationalité.' },
            { field: "Pièce d'identité", type: 'Section 7', detail: 'Type (CNI, Passeport, Carte de séjour, Permis de conduire), numéro, date d’expiration — déclenche l’alerte « Document expiré ».' },
            { field: "Contact d'urgence", type: 'Section 8', detail: 'Nom complet, téléphone, lien de parenté (« Père, conjoint… »).' },
            { field: 'Évaluation & KPI', type: 'Section 9', detail: 'Score d’évaluation 0 à 5, KPI mensuel « Objectifs atteints / Non atteint ». Masquée à la création. Utilisé par les règles de paie (prime de performance) et de notification.' }]
            } />
          
        </DocSection>

        <DocSection letter="10" Icon={Paperclip} eyebrow="Pièces" title="Photos, documents, champs personnalisés" gradient={GRAD.orange}>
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
          title="Exemple : créer un CDD payé par Wave"
          steps={[
          <>Onglet <Ui>Employés</Ui> → bouton de création. La page « Nouvel employé » s'ouvre.</>,
          <>Section 1 : Prénom, Nom, Poste « Assistante comptable », Département, Type de contrat <strong>CDD</strong>, Durée « 12 mois », date d'embauche.</>,
          <>Section 2 : Mode <strong>Fixe mensuel</strong>, salaire brut. Section 3 : Arrivée 08:00, Pause 13:00, Durée 60, Départ 17:00, Jours off « Sam, Dim ».</>,
          <>Section 4 : laissez « Régime par défaut » ou choisissez le régime adapté.</>,
          <>Section 5 : cliquez <Ui>Mobile Money</Ui>, opérateur <strong>Wave</strong>, numéro et titulaire.</>,
          <>Sections 6 à 8 : coordonnées, CNI et contact d'urgence. Section 11 : joignez le contrat signé.</>,
          <>Cliquez <Ui>Créer la fiche</Ui>.</>]
          }
          result="l'employé apparaît dans la liste, peut pointer, recevoir des emails internes et sera inclus dans la prochaine paie." />
        

        <Messages
          items={[
          { tone: 'error', text: 'Prénom et nom obligatoires', when: 'Champs d’identité vides.' },
          { tone: 'error', text: 'Taux horaire requis pour le mode horaire', when: 'Mode Horaire sans taux.' },
          { tone: 'success', text: 'Document ajouté', when: 'Également « Document remplacé » / « Document supprimé ».' },
          { tone: 'success', text: 'Photo ajoutée', when: 'Également « Photo supprimée ».' },
          { tone: 'success', text: 'Champs personnalisés enregistrés', when: 'Sauvegarde des paires clé/valeur.' }]
          } />
        

        <Callout variant="warning" title="Départ d'un employé : désactiver, pas supprimer" Icon={Power}>
          <p>
            Pour un départ, utilisez <Ui>Désactiver</Ui>, puis lancez la checklist d'offboarding
            (chapitre 37) pour révoquer ses accès et récupérer son matériel. La suppression efface
            l'historique.
          </p>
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
          eyebrow="Consulter"
          title="La fiche détaillée et l'annuaire"
          description="Deux vues de lecture : la fiche complète d'un employé (13 sections, sans modification possible) et le répertoire, annuaire de l'entreprise regroupé par département."
          Icon={BookUser}
          gradient={GRAD.indigo} />
        

        <WhereToFind path={['Employés', 'Clic sur un employé']} route="/app/employes/:id" />

        <div className="doc-prose">
          <p>
            L'en-tête affiche la photo (ou les initiales), un point <Pill tone="success">Actif</Pill> /{' '}
            <Pill tone="danger">Inactif</Pill>, l'identifiant court, le poste et le département. Deux
            boutons : <Ui>Badge</Ui> et <Ui>Modifier la fiche</Ui>. Les valeurs vides s'affichent « — »,
            les booléens « Oui » / « Non ».
          </p>
        </div>

        <EnumList
          title="Les 13 sections de la fiche"
          columns={3}
          items={[
          { label: '1. Informations générales', desc: 'Identité, contrat, essai, mode de travail.' },
          { label: '2. Salaire & mode de calcul', desc: 'Mode, salaire, taux horaire.' },
          { label: '3. Horaires de référence', desc: 'Arrivée, pause, départ, jours off, congés.' },
          { label: '4. Régime de paiement', desc: 'Régime appliqué ou « Aucun régime ».' },
          { label: '5. Moyen de paiement', desc: 'Données de paiement.' },
          { label: '6. Contact & état civil', desc: 'Coordonnées et naissance.' },
          { label: "7. Pièce d'identité", desc: 'Type, numéro, expiration.' },
          { label: "8. Contact d'urgence", desc: 'Nom, téléphone, lien.' },
          { label: '9. Évaluation & KPI', desc: 'Score et objectifs.' },
          { label: '10. Photos', desc: 'Galerie avec « Télécharger ».' },
          { label: '11. Documents', desc: 'Liste téléchargeable.' },
          { label: '12. Champs personnalisés', desc: 'Données complémentaires.' },
          { label: '13. Données système', desc: 'Matricule, statut du jour, heures d’arrivée/départ, email interne, date de création.' }]
          } />
        

        <DocSection letter="R" Icon={ListChecks} eyebrow="Répertoire" title="L'annuaire de l'entreprise" gradient={GRAD.yellow} intro="Liste à gauche, fiche contact à droite.">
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
          
          <p className="text-[13px] text-ink-600">La liste est triée par ordre alphabétique et groupée par département (en-têtes fixes au défilement).</p>
        </DocSection>

        <Procedure
          title="Exemple : appeler rapidement un collaborateur"
          steps={[
          <>Ouvrez <em>Répertoire</em>, tapez les premières lettres du nom.</>,
          <>Cliquez le contact : sa fiche s'affiche à droite.</>,
          <>Cliquez le numéro de téléphone (ouvre l'application d'appel) ou l'email.</>]
          } />
        

        <Messages
          items={[
          { tone: 'error', text: 'Identifiant employé introuvable.', when: 'Lien invalide ou employé supprimé. Repassez par « Tous les employés ».' },
          { tone: 'error', text: 'Erreur lors du téléchargement.', when: 'Photo ou document indisponible, réessayez.' }]
          } />
        
      </ChapterShell>
    </div>);

}