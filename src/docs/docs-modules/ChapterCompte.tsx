import React from 'react';
import { Building2, Activity, Download, LifeBuoy, AlertOctagon, Smartphone, Monitor, QrCode } from 'lucide-react';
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

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 33 — PROFIL ENTREPRISE, ABONNEMENT, RGPD & SUPPORT
   ════════════════════════════════════════════════════════════════ */
export function Chapter33Compte() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-33">
        <SectionTitle
          step="33"
          eyebrow="Votre compte entreprise"
          title="Profil, abonnement, données et support"
          description="La page Profil centralise la vie de votre compte : identité, abonnement et paiements, automatisations actives, export RGPD, tickets de support, historique des demandes et zone sensible (résiliation, suppression)."
          Icon={Building2}
          gradient={GRAD.ink} />
        

        <WhereToFind path={['Menu', 'Profil']} route="/app/profil" />

        <TabsOverview
          tabs={[
          { name: 'Profil', Icon: Building2, desc: 'Vue d’ensemble du compte, 7 sections décrites ci-dessous.' },
          { name: 'Paramètres', Icon: Activity, desc: 'Profil entreprise, localisation du siège (périmètre IP de 40 km), planning hebdomadaire, recherche par matricule — détaillés au chapitre 15.' }]
          } />
        

        <p className="text-[13.5px] text-ink-700">
          En-tête : logo, nom, secteur, « depuis {'{date}'} », employés actifs / total, boutons <Ui>Modifier</Ui> (vers Paramètres) et <Ui>Abonnement</Ui>.
        </p>

        <EnumList
          title="Les 7 sections de l'onglet Profil"
          columns={2}
          items={[
          { label: '1. Identité', desc: 'Email, téléphone, site, adresse en lecture. Modification uniquement via Paramètres, phrase secrète requise.' },
          { label: '2. Abonnement & paiements', desc: 'Formule, statut, prochaine échéance, jours restants ; 5 derniers paiements ; « Gérer l’abonnement ».' },
          { label: '3. Automatisations & activité', desc: 'Badge/Pointage, Planning chargé, Règles de paie, Planifications paie (actif/inactif) + compteurs.' },
          { label: '4. Export de vos données (RGPD)', desc: 'Archive ZIP chiffrée complète, lien valable 24 h.' },
          { label: '5. Support & tickets', desc: 'Vos tickets et les réponses de l’équipe.' },
          { label: '6. Historique des demandes', desc: 'Résiliations, suppressions/exports, tickets fermés.' },
          { label: '7. Zone sensible', desc: 'Résiliation de l’abonnement, demande RGPD de suppression.' }]
          } />
        

        <StatusFlow
          title="Statuts des demandes et tickets"
          states={[
          { label: 'En attente', tone: 'accent', desc: 'Reçue, non traitée.' },
          { label: 'En cours', tone: 'info', desc: 'Prise en charge.' },
          { label: 'Traité', tone: 'success', desc: 'Demande exécutée (export téléchargeable).' },
          { label: 'Refusé', tone: 'danger', desc: 'Demande rejetée.' },
          { label: 'Ouvert / Résolu / Fermé', tone: 'neutral', desc: 'Cycle d’un ticket de support.' }]
          } />
        

        <DocSection letter="4" Icon={Download} eyebrow="RGPD" title="Exporter toutes vos données" gradient={GRAD.green}>
          <ActionTable
            rows={[
            { action: 'Exporter maintenant', effect: '« Export téléchargé » ou « Export demandé — vous recevrez un lien sous peu ».' },
            { action: 'Ouvrir une demande', effect: 'Fenêtre RGPD : type Export ou Suppression, Raison (obligatoire), Détails.' },
            { action: 'Télécharger l’export', effect: 'Dans l’historique, quand la demande est « Traité » et non expirée.' }]
            } />
          
        </DocSection>

        <DocSection letter="5" Icon={LifeBuoy} eyebrow="Support" title="Ouvrir un ticket" gradient={GRAD.blue}>
          <FieldTable
            rows={[
            { field: 'Sujet', type: 'Texte', required: true, detail: '« Sujet et message requis » si manquant.' },
            { field: 'Catégorie', type: 'Liste', detail: 'general, technique, facturation, bug.' },
            { field: 'Priorité', type: 'Liste', detail: 'basse, normale, haute, critique.' },
            { field: 'Message', type: 'Texte long', required: true, detail: 'Décrivez le problème, l’écran concerné et les étapes.' }]
            } />
          
        </DocSection>

        <DocSection letter="7" Icon={AlertOctagon} eyebrow="Zone sensible" title="Résilier ou supprimer" gradient={GRAD.red}>
          <FieldTable
            title="Fenêtre de résiliation"
            rows={[
            { field: 'Raison principale', type: 'Choix unique', required: true, detail: 'Trop cher, Manque de fonctionnalités, Migration vers un autre outil, Activité arrêtée, Autre.' },
            { field: 'Détails complémentaires', type: 'Texte long', detail: 'Facultatif.' }]
            } />
          
          <Callout variant="warning" title="La suppression est irréversible">
            <p>« Action irréversible. Toutes vos données seront effacées après validation. » Faites toujours un export RGPD avant.</p>
          </Callout>
        </DocSection>

        <Procedure
          title="Exemple : signaler un bug au support"
          steps={[
          <>Section Support › <Ui>Nouveau ticket</Ui>.</>,
          <>Sujet « Export Excel paie vide », Catégorie <strong>bug</strong>, Priorité <strong>haute</strong>.</>,
          <>Message : période concernée, étapes réalisées, message d'erreur affiché.</>,
          <>Cliquez <Ui>Envoyer</Ui>.</>]
          }
          result="« Ticket envoyé » ; la réponse apparaîtra sur la carte du ticket." />
        

        <Messages
          items={[
          { tone: 'error', text: 'La raison est requise', when: 'Résiliation sans raison.' },
          { tone: 'success', text: 'Demande de résiliation enregistrée', when: 'Le bouton affiche ensuite le statut de la demande.' },
          { tone: 'success', text: "Demande d'export enregistrée", when: 'Aussi « Demande de suppression enregistrée ».' },
          { tone: 'error', text: "Échec de l'export", when: 'Réessayez plus tard ou ouvrez une demande.' },
          { tone: 'success', text: 'Ticket envoyé', when: 'Ticket créé.' }]
          } />
        
      </ChapterShell>
    </div>);

}

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 34 — APPLICATIONS MOBILE & DESKTOP
   ════════════════════════════════════════════════════════════════ */
export function Chapter34Applications() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-34">
        <SectionTitle
          step="34"
          eyebrow="Distribution"
          title="Applications mobile employé et desktop Collabo"
          description="Depuis les Paramètres, distribuez l'application mobile Android à vos employés via un QR code, et téléchargez l'application de bureau Collabo pour Windows."
          Icon={Smartphone}
          gradient={GRAD.cyan} />
        

        <WhereToFind path={['Paramètres', 'Application mobile employé / Application desktop Collabo']} route="/app/parametres" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <DocSection letter="M" Icon={QrCode} eyebrow="Application mobile employé" title="QR code & APK" gradient={GRAD.green}>
            <ActionTable
              rows={[
              { action: 'QR code', effect: 'À scanner par l’employé : ouvre le téléchargement de l’APK.' },
              { action: 'Télécharger le QR', effect: 'Image à imprimer ou afficher.' },
              { action: 'Télécharger l’APK', effect: 'Lien direct du fichier.' },
              { action: 'Rafraîchir / Réessayer', effect: 'Recharge QR et version (« QR code rafraîchi »).' }]
              } />
            
            <p className="text-[12.5px] text-ink-600">Le bandeau indique le nom, la taille et la date de la version. « Aucune version publiée » : l'administrateur doit déposer <code className="inline">sirh-employe-latest.apk</code>.</p>
          </DocSection>
          <DocSection letter="D" Icon={Monitor} eyebrow="Application desktop" title="Collabo pour Windows" gradient={GRAD.indigo}>
            <ActionTable rows={[{ action: 'Télécharger pour Windows', effect: 'Installateur pour Windows 10 et 11 (« Téléchargement lancé »).' }]} />
            <p className="text-[12.5px] text-ink-600">« Aucune version publiée » : l'installateur <code className="inline">Collabo_1.0.0_x64-setup.exe</code> n'est pas encore déposé sur le serveur.</p>
          </DocSection>
        </div>

        <Procedure
          title="Exemple : équiper toute l'équipe en 5 minutes"
          steps={[
          <>Paramètres › Application mobile employé › <Ui>Télécharger le QR</Ui>.</>,
          <>Imprimez le QR et affichez-le en salle de pause, ou envoyez-le par la messagerie interne.</>,
          <>Chaque employé scanne, installe l'APK (autoriser les sources inconnues sur Android) et se connecte.</>]
          }
          result="vos employés accèdent à leur espace depuis leur téléphone." />
        

        <Callout variant="info" title="Messages possibles">
          <p>« QR indisponible. Vérifiez que l'API mobile est déployée. » — contactez le support. <Pill tone="danger">Téléchargement impossible</Pill> — réessayez plus tard.</p>
        </Callout>
      </ChapterShell>
    </div>);

}