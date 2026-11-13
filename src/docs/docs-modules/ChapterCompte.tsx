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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 33 — PROFIL ENTREPRISE, ABONNEMENT, RGPD & SUPPORT
   ════════════════════════════════════════════════════════════════ */
export function Chapter33Compte() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-33">
        <SectionTitle
          step="33"
          eyebrow={tt("Votre compte entreprise")}
          title={tt("Profil, abonnement, données et support")}
          description={tt("La page Profil centralise la vie de votre compte : identité, abonnement et paiements, automatisations actives, export RGPD, tickets de support, historique des demandes et zone sensible (résiliation, suppression).")}
          Icon={Building2}
          gradient={GRAD.ink} />
        

        <WhereToFind path={['Menu', 'Profil']} route="/app/profil" />

        <TabsOverview
          tabs={[
          { name: 'Profil', Icon: Building2, desc: tt("Vue d’ensemble du compte, 7 sections décrites ci-dessous.") },
          { name: 'Paramètres', Icon: Activity, desc: tt("Profil entreprise, localisation du siège (périmètre IP de 40 km), planning hebdomadaire, recherche par matricule — détaillés au chapitre 15.") }]
          } />
        

        <p className="text-[13.5px] text-ink-700">{tt("En-tête : logo, nom, secteur, « depuis {date} », employés actifs / total, boutons")}{" "}<Ui>{tt("Modifier")}</Ui>{" "}{tt("(vers Paramètres) et")}{" "}<Ui>{tt("Abonnement")}</Ui>.
        </p>

        <EnumList
          title={tt("Les 7 sections de l'onglet Profil")}
          columns={2}
          items={[
          { label: tt("1. Identité"), desc: tt("Email, téléphone, site, adresse en lecture. Modification uniquement via Paramètres, phrase secrète requise.") },
          { label: tt("2. Abonnement & paiements"), desc: tt("Formule, statut, prochaine échéance, jours restants ; 5 derniers paiements ; « Gérer l’abonnement ».") },
          { label: tt("3. Automatisations & activité"), desc: tt("Badge/Pointage, Planning chargé, Règles de paie, Planifications paie (actif/inactif) + compteurs.") },
          { label: tt("4. Export de vos données (RGPD)"), desc: tt("Archive ZIP chiffrée complète, lien valable 24 h.") },
          { label: tt("5. Support & tickets"), desc: tt("Vos tickets et les réponses de l’équipe.") },
          { label: tt("6. Historique des demandes"), desc: tt("Résiliations, suppressions/exports, tickets fermés.") },
          { label: tt("7. Zone sensible"), desc: tt("Résiliation de l’abonnement, demande RGPD de suppression.") }]
          } />
        

        <StatusFlow
          title={tt("Statuts des demandes et tickets")}
          states={[
          { label: tt("En attente"), tone: 'accent', desc: tt("Reçue, non traitée.") },
          { label: tt("En cours"), tone: 'info', desc: tt("Prise en charge.") },
          { label: tt("Traité"), tone: 'success', desc: tt("Demande exécutée (export téléchargeable).") },
          { label: tt("Refusé"), tone: 'danger', desc: tt("Demande rejetée.") },
          { label: tt("Ouvert / Résolu / Fermé"), tone: 'neutral', desc: tt("Cycle d’un ticket de support.") }]
          } />
        

        <DocSection letter="4" Icon={Download} eyebrow={tt("RGPD")} title={tt("Exporter toutes vos données")} gradient={GRAD.green}>
          <ActionTable
            rows={[
            { action: 'Exporter maintenant', effect: '« Export téléchargé » ou « Export demandé — vous recevrez un lien sous peu ».' },
            { action: 'Ouvrir une demande', effect: 'Fenêtre RGPD : type Export ou Suppression, Raison (obligatoire), Détails.' },
            { action: 'Télécharger l’export', effect: 'Dans l’historique, quand la demande est « Traité » et non expirée.' }]
            } />
          
        </DocSection>

        <DocSection letter="5" Icon={LifeBuoy} eyebrow={tt("Support")} title={tt("Ouvrir un ticket")} gradient={GRAD.blue}>
          <FieldTable
            rows={[
            { field: 'Sujet', type: 'Texte', required: true, detail: '« Sujet et message requis » si manquant.' },
            { field: 'Catégorie', type: 'Liste', detail: 'general, technique, facturation, bug.' },
            { field: 'Priorité', type: 'Liste', detail: 'basse, normale, haute, critique.' },
            { field: 'Message', type: 'Texte long', required: true, detail: 'Décrivez le problème, l’écran concerné et les étapes.' }]
            } />
          
        </DocSection>

        <DocSection letter="7" Icon={AlertOctagon} eyebrow={tt("Zone sensible")} title={tt("Résilier ou supprimer")} gradient={GRAD.red}>
          <FieldTable
            title={tt("Fenêtre de résiliation")}
            rows={[
            { field: 'Raison principale', type: 'Choix unique', required: true, detail: 'Trop cher, Manque de fonctionnalités, Migration vers un autre outil, Activité arrêtée, Autre.' },
            { field: 'Détails complémentaires', type: 'Texte long', detail: 'Facultatif.' }]
            } />
          
          <Callout variant="warning" title={tt("La suppression est irréversible")}>
            <p>{tt("« Action irréversible. Toutes vos données seront effacées après validation. » Faites toujours un export RGPD avant.")}</p>
          </Callout>
        </DocSection>

        <Procedure
          title={tt("Exemple : signaler un bug au support")}
          steps={[
          <>{tt("Section Support ›")}{" "}<Ui>{tt("Nouveau ticket")}</Ui>.</>,
          <>{tt("Sujet « Export Excel paie vide », Catégorie")}{" "}<strong>bug</strong>{tt(", Priorité")}{" "}<strong>haute</strong>.</>,
          <>{tt("Message : période concernée, étapes réalisées, message d'erreur affiché.")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Envoyer")}</Ui>.</>]
          }
          result="« Ticket envoyé » ; la réponse apparaîtra sur la carte du ticket." />
        

        <Messages
          items={[
          { tone: 'error', text: tt("La raison est requise"), when: 'Résiliation sans raison.' },
          { tone: 'success', text: tt("Demande de résiliation enregistrée"), when: 'Le bouton affiche ensuite le statut de la demande.' },
          { tone: 'success', text: tt("Demande d'export enregistrée"), when: 'Aussi « Demande de suppression enregistrée ».' },
          { tone: 'error', text: tt("Échec de l'export"), when: 'Réessayez plus tard ou ouvrez une demande.' },
          { tone: 'success', text: tt("Ticket envoyé"), when: 'Ticket créé.' }]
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
          eyebrow={tt("Distribution")}
          title={tt("Applications mobile employé et desktop Collabo")}
          description={tt("Depuis les Paramètres, distribuez l'application mobile Android à vos employés via un QR code, et téléchargez l'application de bureau Collabo pour Windows.")}
          Icon={Smartphone}
          gradient={GRAD.cyan} />
        

        <WhereToFind path={['Paramètres', 'Application mobile employé / Application desktop Collabo']} route="/app/parametres" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <DocSection letter="M" Icon={QrCode} eyebrow={tt("Application mobile employé")} title={tt("QR code & APK")} gradient={GRAD.green}>
            <ActionTable
              rows={[
              { action: 'QR code', effect: 'À scanner par l’employé : ouvre le téléchargement de l’APK.' },
              { action: 'Télécharger le QR', effect: 'Image à imprimer ou afficher.' },
              { action: 'Télécharger l’APK', effect: 'Lien direct du fichier.' },
              { action: 'Rafraîchir / Réessayer', effect: 'Recharge QR et version (« QR code rafraîchi »).' }]
              } />
            
            <p className="text-[12.5px] text-ink-600">{tt("Le bandeau indique le nom, la taille et la date de la version. « Aucune version publiée » : l'administrateur doit déposer")}{" "}<code className="inline">sirh-employe-latest.apk</code>.</p>
          </DocSection>
          <DocSection letter="D" Icon={Monitor} eyebrow={tt("Application desktop")} title={tt("Collabo pour Windows")} gradient={GRAD.indigo}>
            <ActionTable rows={[{ action: 'Télécharger pour Windows', effect: 'Installateur pour Windows 10 et 11 (« Téléchargement lancé »).' }]} />
            <p className="text-[12.5px] text-ink-600">{tt("« Aucune version publiée » : l'installateur")}{" "}<code className="inline">Collabo_1.0.0_x64-setup.exe</code>{" "}{tt("n'est pas encore déposé sur le serveur.")}</p>
          </DocSection>
        </div>

        <Procedure
          title={tt("Exemple : équiper toute l'équipe en 5 minutes")}
          steps={[
          <>{tt("Paramètres › Application mobile employé ›")}{" "}<Ui>{tt("Télécharger le QR")}</Ui>.</>,
          <>{tt("Imprimez le QR et affichez-le en salle de pause, ou envoyez-le par la messagerie interne.")}</>,
          <>{tt("Chaque employé scanne, installe l'APK (autoriser les sources inconnues sur Android) et se connecte.")}</>]
          }
          result="vos employés accèdent à leur espace depuis leur téléphone." />
        

        <Callout variant="info" title={tt("Messages possibles")}>
          <p>{tt("« QR indisponible. Vérifiez que l'API mobile est déployée. » — contactez le support.")}{" "}<Pill tone="danger">{tt("Téléchargement impossible")}</Pill>{" "}{tt("— réessayez plus tard.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}