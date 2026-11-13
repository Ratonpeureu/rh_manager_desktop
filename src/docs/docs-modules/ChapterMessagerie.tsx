import React from 'react';
import { Mail, Inbox, PenSquare, Lock, ShieldCheck, KeyRound, Paperclip } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill, KV } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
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
   CHAPITRE 27 — MESSAGERIE INTERNE & ENVOI SÉCURISÉ
   ════════════════════════════════════════════════════════════════ */
export function Chapter27Messagerie() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-27">
        <SectionTitle
          step="27"
          eyebrow={tt("Messagerie interne · Chiffrée")}
          title={tt("Échanger avec vos employés en toute confidentialité")}
          description={tt("Une boîte mail RH isolée et chiffrée pour les échanges courants, plus un canal SecureSend chiffré de bout en bout pour les documents sensibles : code à usage unique, expiration, nombre d'ouvertures limité, révocation.")}
          Icon={Mail}
          gradient={GRAD.blue} />
        

        <WhereToFind path={['Menu', 'Messagerie']} route="/app/emails" />

        <div className="doc-prose">
          <p>{tt("Chaque entreprise dispose d'une adresse RH interne (affichée « Boîte … — isolée, chiffrée à la volée ») et chaque employé d'une adresse du type")}{" "}<code>employe_xxxxx@internal.rh</code>{tt(". Si le message « Adresse RH non configurée » apparaît, contactez le support pour activer la boîte.")}</p>
        </div>

        <EnumList
          title={tt("Indicateurs & dossiers")}
          columns={4}
          items={[
          { label: tt("Reçus"), desc: tt("Messages entrants.") },
          { label: tt("Non lus"), desc: tt("À lire (point + gras).") },
          { label: tt("Envoyés"), desc: tt("Messages sortants.") },
          { label: tt("Total"), desc: tt("Tous les messages.") }]
          } />
        

        <DocSection letter="A" Icon={Inbox} eyebrow={tt("Boîte standard")} title={tt("Lire, chercher, trier")} gradient={GRAD.yellow}>
          <ActionTable
            rows={[
            { action: 'Dossiers', effect: 'Boîte de réception, Non lus, Envoyés, Tous les messages (avec compteurs).' },
            { action: 'Recherche', effect: '« Rechercher dans sujet + contenu… ». Filtres Depuis le / Jusqu’au, Non lus / Lus, Effacer.' },
            { action: 'Charger plus de mails', effect: 'Affiche les messages suivants (5 par page).' },
            { action: 'Répondre', effect: 'Pré-remplit « Re: sujet » et cite le message.' },
            { action: 'Transférer', effect: 'Pré-remplit « Tr: sujet » avec le contenu.' },
            { action: 'Pièces jointes (n)', effect: 'Cliquez une pièce pour la télécharger.' },
            { action: 'Supprimer', effect: 'Un message (« Supprimer ce message ? ») ou plusieurs via les cases à cocher.', danger: true }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("La boîte se rafraîchit automatiquement environ toutes les 100 secondes quand l'onglet est visible. Les liens dans les messages sont cliquables.")}</p>
        </DocSection>

        <DocSection letter="B" Icon={PenSquare} eyebrow={tt("Bouton Composer")} title={tt("Envoyer un message standard")} gradient={GRAD.green}>
          <FieldTable
            rows={[
            { field: 'Destinataire', type: 'Email + suggestions', required: true, detail: 'Autocomplétion des contacts ; raccourcis « RH (moi) » et « Système ».' },
            { field: 'Sujet', type: 'Texte', required: true, detail: '« Destinataire et sujet requis » si vide.' },
            { field: 'Message', type: 'Texte long', detail: 'Corps du message.' },
            { field: 'Pièces jointes', type: 'Fichiers', detail: 'Max. 50 Mo par fichier, 100 Mo cumulés. Les pièces sont chiffrées.' }]
            } />
          
        </DocSection>

        <DocSection
          letter="C"
          Icon={ShieldCheck}
          eyebrow={tt("Bouton Sécurisé · SecureSend")}
          title={tt("Envoyer un paquet chiffré de bout en bout")}
          gradient={GRAD.ink}
          intro="Pour un bulletin, un contrat, une sanction : le destinataire ne peut ouvrir le paquet qu'avec un code que vous lui transmettez par un autre canal.">
          
          <FieldTable
            rows={[
            { field: 'Destinataire / Sujet', type: 'Texte', required: true, detail: 'Comme un message standard.' },
            { field: 'Message (chiffré)', type: 'Texte long', detail: 'Contenu chiffré.' },
            { field: "Phrase secrète de l'entreprise", type: 'Mot de passe', required: true, detail: 'Déchiffre vos documents avant le ré-chiffrement E2E. Reste locale, jamais stockée.' },
            { field: 'Expiration (heures)', type: '1 à 720', detail: '72 h par défaut.' },
            { field: 'Ouvertures max', type: '1 à 20', detail: '3 par défaut.' },
            { field: 'Pièces jointes (documents)', type: 'Liste à cocher', detail: '« Charger mes documents » liste vos documents gérés.' }]
            } />
          
          <div className="panel p-4">
            <div className="label-micro mb-2">{tt("Après l'envoi — « Paquet sécurisé envoyé »")}</div>
            <KV label={tt("Code de déchiffrement")} value="XXXX-XXXX-XXXX-XXXX · affiché une seule fois" bold />
            <KV label={tt("Expire le")} value="Date limite d’ouverture" />
            <KV label={tt("Ouvertures max")} value="Nombre autorisé" />
            <KV label={tt("Pièces jointes")} value="Nombre de documents" />
          </div>
          <Callout variant="warning" title={tt("Transmettez le code hors-bande")} Icon={KeyRound}>
            <p>{tt("SMS, téléphone ou en personne — jamais par email ou messagerie. Copiez-le avec le bouton copie avant de cliquer")}{" "}<Ui>{tt("Terminé")}</Ui>.</p>
          </Callout>
        </DocSection>

        <DocSection letter="D" Icon={Lock} eyebrow={tt("Bouton Boîte sécurisée")} title={tt("Ouvrir ou révoquer un paquet")} gradient={GRAD.violet}>
          <StatusFlow
            title={tt("Statuts d'un paquet")}
            states={[
            { label: 'ouvert', tone: 'success', desc: tt("Déchiffré par le destinataire.") },
            { label: tt("verrouillé"), tone: 'accent', desc: tt("5 codes erronés : verrouillage automatique.") },
            { label: tt("révoqué"), tone: 'danger', desc: tt("Annulé par l’expéditeur.") },
            { label: tt("expiré"), tone: 'neutral', desc: tt("Délai dépassé.") },
            { label: tt("épuisé"), tone: 'neutral', desc: tt("Nombre d’ouvertures atteint.") }]
            } />
          
          <ActionTable
            rows={[
            { action: 'Reçus (n) / Envoyés (n)', effect: 'Deux onglets. Chaque paquet affiche « restantes/max ouvertures ».' },
            { action: 'Déchiffrer et ouvrir', effect: 'Paquet reçu : saisir le code au format XXXX-XXXX-XXXX-XXXX (5 tentatives maximum).' },
            { action: 'Révoquer ce paquet', effect: 'Paquet envoyé : le destinataire ne pourra plus l’ouvrir.', danger: true }]
            } />
          
        </DocSection>

        <Procedure
          title={tt("Exemple : envoyer un contrat confidentiel")}
          steps={[
          <>{tt("Cliquez")}{" "}<Ui>{tt("Sécurisé")}</Ui>{tt(". Destinataire : l'adresse interne de l'employé ; Sujet « Votre contrat CDI ».")}</>,
          <>{tt("Saisissez la phrase secrète de l'entreprise, Expiration")}{" "}<strong>48</strong>{" "}{tt("h, Ouvertures max")}{" "}<strong>2</strong>.</>,
          <><Ui>{tt("Charger mes documents")}</Ui>{tt(", cochez le contrat.")}</>,
          <>{tt("Envoyez. Copiez le")}{" "}<strong>{tt("Code de déchiffrement")}</strong>{tt(", puis")}{" "}<Ui>{tt("Terminé")}</Ui>.</>,
          <>{tt("Appelez l'employé et dictez-lui le code.")}</>]
          }
          result="l'employé ouvre le paquet avec le code ; vous voyez le statut passer à « ouvert » dans la Boîte sécurisée." />
        

        <Messages
          items={[
          { tone: 'success', text: tt("Message envoyé"), when: 'Envoi standard.' },
          { tone: 'success', text: tt("Message sécurisé envoyé"), when: 'Paquet E2E créé.' },
          { tone: 'error', text: tt("Phrase secrète requise"), when: 'SecureSend sans phrase secrète.' },
          { tone: 'error', text: tt("Format de code invalide (XXXX-XXXX-XXXX-XXXX)"), when: 'Code mal saisi.' },
          { tone: 'error', text: tt("Code incorrect"), when: 'Mauvais code : une tentative est consommée.' },
          { tone: 'success', text: tt("Paquet révoqué"), when: 'Révocation réussie.' }]
          } />
        

        <Callout variant="security" title={tt("Toutes les pièces jointes sont chiffrées")} Icon={Paperclip}>
          <p>{tt("Messages standards : chiffrés au repos. SecureSend : chiffrés de bout en bout, le serveur ne peut pas lire le contenu sans le code. Voir aussi le chapitre 13")}{" "}<Pill tone="info">{tt("Sécurité")}</Pill>.
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}