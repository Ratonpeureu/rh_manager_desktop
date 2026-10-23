import React from 'react';
import { FileQuestion, Inbox, Send, FileCog, FileDown } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  TabsOverview,
  DocSection,
  FieldTable,
  ActionTable,
  Procedure,
  Messages } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 25 — GESTION DES DEMANDES RH
   ════════════════════════════════════════════════════════════════ */
export function Chapter25Demandes() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-25">
        <SectionTitle
          step="25"
          eyebrow="Ressources humaines · Demandes"
          title="Traiter les demandes des employés, envoyer les vôtres"
          description="Attestations, autorisations, justificatifs : les demandes envoyées par les employés arrivent ici, avec leur document généré. Vous pouvez aussi émettre des demandes vers un employé et associer un modèle de document à chaque type."
          Icon={FileQuestion}
          gradient={GRAD.orange} />
        

        <WhereToFind path={['Menu', 'Demandes RH']} route="/app/demandes" />

        <TabsOverview
          tabs={[
          { name: 'Reçues', Icon: Inbox, desc: 'Demandes soumises par les employés, à approuver ou rejeter.' },
          { name: 'Émises par le RH', Icon: Send, desc: 'Demandes que vous adressez à un employé (document + email).' },
          { name: 'Configuration', Icon: FileCog, desc: 'Association d’un template DOCX à chaque type de demande.' }]
          } />
        

        <DocSection letter="A" Icon={Inbox} eyebrow="Onglet 1" title="Reçues" gradient={GRAD.yellow}>
          <FieldTable
            title="Filtres"
            rows={[
            { field: 'Type de demande', type: 'Liste', detail: '« Tous les types » par défaut.' },
            { field: 'Statut', type: 'Liste', detail: 'Statuts présents dans vos données.' },
            { field: 'Employé', type: 'Liste', detail: '« Tous les employés ».' },
            { field: 'Du / Au', type: 'Dates', detail: 'Période de la demande.' },
            { field: 'Onglets workflow', type: 'Onglets', detail: '« Toutes » + un onglet par circuit de validation, avec compteur.' }]
            } />
          
          <p className="text-[13px] text-ink-600">
            Chaque carte montre l'aperçu du document, le type, le statut, l'employé (matricule), le
            workflow, les dates, le délai RH et la mention <Pill tone="danger">Justificatif requis</Pill>.
            Cliquez <Ui>Ouvrir la demande</Ui>.
          </p>
          <ActionTable
            title="Panneau de détail"
            rows={[
            { action: 'Sections de lecture', effect: 'Employé (nom, poste, département), Détail (dates, délai RH, justificatif : Fichier joint / Requis — non joint / Non requis, description), Solde de congé éventuel, Document.' },
            { action: 'Télécharger le justificatif', effect: 'Pièce jointe fournie par l’employé.' },
            { action: 'DOCX / PDF', effect: 'Télécharge le document généré dans le format voulu.' },
            { action: 'Réponse', effect: 'Message facultatif adressé à l’employé.' },
            { action: 'Approuver', effect: 'Actif uniquement si la demande est en attente.' },
            { action: 'Rejeter', effect: 'Actif uniquement si la demande est en attente.', danger: true }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Send} eyebrow="Onglet 2" title="Émises par le RH" gradient={GRAD.blue} intro={<>Bouton <Ui>Créer une demande RH</Ui> → fenêtre « Nouvelle demande RH ».</>}>
          <FieldTable
            rows={[
            { field: 'Employé destinataire', type: 'Liste', required: true, detail: '« — Choisir — » par défaut.' },
            { field: 'Type de demande', type: 'Liste', detail: 'Types de demandes RH → Employé.' },
            { field: 'Objet', type: 'Texte', required: true, detail: 'Ex. « Absence du 01/11/2026 ».' },
            { field: 'Message', type: 'Texte long', required: true, detail: 'Corps du message envoyé à l’employé.' },
            { field: 'Délai de réponse (jours)', type: 'Nombre ≥ 0', detail: 'Pré-rempli selon le type (3 jours sinon).' }]
            } />
          
          <p className="text-[13px] text-ink-600">
            <Ui>Créer et envoyer</Ui> génère le document (si un template est associé) et envoie un email
            interne. Cliquez une demande émise pour voir son statut, la limite et la réponse de l'employé.
          </p>
        </DocSection>

        <DocSection letter="C" Icon={FileCog} eyebrow="Onglet 3" title="Configuration des templates" gradient={GRAD.violet}>
          <p className="text-[13.5px] text-ink-700 leading-relaxed">
            Deux tableaux : <strong>Demandes Employé → RH</strong> et <strong>Demandes RH → Employé</strong>.
            Pour chaque type (libellé + code, workflow), choisissez un « Template associé ». Seuls les
            modèles au statut <Pill tone="success">ready</Pill> sont proposés (voir chapitre 31). Le
            changement est enregistré immédiatement. Sans template, un document texte simple est produit.
          </p>
        </DocSection>

        <Procedure
          title="Exemple : délivrer une attestation de travail"
          steps={[
          <>Onglet <Ui>Configuration</Ui> : associez le template « Attestation de travail » au type correspondant (une seule fois).</>,
          <>Un employé soumet sa demande depuis son espace : elle apparaît dans <Ui>Reçues</Ui>.</>,
          <>Ouvrez-la, contrôlez le document généré via <Ui>PDF</Ui>.</>,
          <>Écrivez « Votre attestation est disponible » et cliquez <Ui>Approuver</Ui>.</>]
          }
          result="« Demande traitée » ; l'employé reçoit la réponse et son document." />
        

        <Messages
          items={[
          { tone: 'error', text: 'Employé, objet et message sont requis', when: 'Création d’une demande RH incomplète.' },
          { tone: 'success', text: 'Demande créée · document généré · email envoyé', when: 'Avec template. Sans template : « Demande créée · email envoyé ».' },
          { tone: 'success', text: 'Demande traitée', when: 'Après approbation ou rejet.' },
          { tone: 'error', text: 'Échec du traitement', when: 'La demande n’est peut-être plus en attente : rafraîchissez.' },
          { tone: 'success', text: 'Configuration enregistrée', when: 'Template associé.' }]
          } />
        

        <Callout variant="tip" title="Téléchargements" Icon={FileDown}>
          <p>« Justificatif téléchargé » / « Document téléchargé » confirment l'opération ; « Téléchargement impossible » indique un fichier absent côté serveur.</p>
        </Callout>
      </ChapterShell>
    </div>);

}