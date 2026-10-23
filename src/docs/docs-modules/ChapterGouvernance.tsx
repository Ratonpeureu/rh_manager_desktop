import React from 'react';
import { Gauge, Boxes, UserCog, ShieldAlert, Plug, LogOut, ReceiptText, Laptop, Lock, PackagePlus, Wand2 } from 'lucide-react';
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
  KpiDoc,
  Procedure,
  Messages } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 35 — GOUVERNANCE IT : VUE D'ENSEMBLE & TABLEAU DE BORD
   ════════════════════════════════════════════════════════════════ */
export function Chapter35Gouvernance() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-35">
        <SectionTitle
          step="35"
          eyebrow="Gouvernance IT · Direction"
          title="Gouvernance IT : qui a accès à quoi"
          description="Le module qui relie RH et informatique : outils utilisés, accès de chaque employé, licences payées, matériel remis, départs à sécuriser et coffre-fort de secrets. Objectif : zéro accès orphelin, zéro licence dormante."
          Icon={Gauge}
          gradient={GRAD.ink} />
        

        <WhereToFind path={['Menu', 'Gouvernance']} route="/app/gouvernance" />

        <TabsOverview
          title="Les 9 onglets du module"
          tabs={[
          { name: 'Tableau de bord', Icon: Gauge, desc: 'Accès orphelins, économies licences, offboarding en retard (ce chapitre).' },
          { name: 'Outils', Icon: Boxes, desc: 'Catalogue des logiciels de l’entreprise (chapitre 36).' },
          { name: 'Templates de rôle', Icon: UserCog, desc: 'Kits d’arrivée par poste (chapitre 36).' },
          { name: 'Accès', Icon: ShieldAlert, desc: 'Registre et octroi d’accès par employé (chapitre 37).' },
          { name: 'Connecteurs', Icon: Plug, desc: 'Synchronisation Microsoft 365, Google, Slack, AWS… et graphe (chapitre 38).' },
          { name: 'Offboarding', Icon: LogOut, desc: 'Checklist de départ (chapitre 37).' },
          { name: 'Licences', Icon: ReceiptText, desc: 'Contrats, coûts, renouvellements (chapitre 39).' },
          { name: 'Matériel', Icon: Laptop, desc: 'Ordinateurs, téléphones, badges (chapitre 40).' },
          { name: 'Coffre-fort', Icon: Lock, desc: 'Secrets chiffrés zero-knowledge (chapitre 41).' }]
          } />
        

        <DocSection letter="A" Icon={Gauge} eyebrow="Onglet 1" title="Le tableau de bord de la direction" gradient={GRAD.yellow} intro={<>Titre « Accès & risques, {'{date}'} » et bouton <Ui>Rafraîchir</Ui>. Tous les chiffres sont calculés par le serveur.</>}>
          <KpiDoc
            items={[
            { label: 'Accès orphelins', desc: 'Accès encore actifs d’employés partis. Objectif : 0.' },
            { label: 'Économie licences / mois', desc: 'FCFA récupérables en libérant les licences inactives.' },
            { label: 'Offboarding en retard', desc: 'Tâches de départ non complétées à temps.' },
            { label: 'Outils suivis', desc: 'Nombre de lignes de licences suivies.' }]
            } />
          
          <p className="text-[13px] text-ink-600">Un clic sur un indicateur fait défiler jusqu'à la section correspondante. Une barre de repères fixe permet de naviguer : Accès orphelins, Licences, Graphe d'accès, Registre.</p>
          <EnumList
            title="Sections du tableau de bord"
            columns={2}
            items={[
            { label: 'Accès orphelins', desc: 'Cartes employé · outil · date d’octroi · tag « orphelin ». Vide : « Rien à révoquer ».' },
            { label: 'Détail des licences', desc: 'Barre verte (utilisées) / rouge (inactives), Payées, Utilisées, Inactives, Économie / mois.' },
            { label: "Graphe d'accès", desc: 'Constellation intégrée (chapitre 38).' },
            { label: 'Registre', desc: 'Registre des accès intégré (chapitre 37).' }]
            } />
          
        </DocSection>

        <Callout variant="info" title="Parcours recommandé de mise en place">
          <p>
            <Pill tone="accent">1</Pill> Outils → <Pill tone="accent">2</Pill> Connecteurs →{' '}
            <Pill tone="accent">3</Pill> Templates de rôle → <Pill tone="accent">4</Pill> Licences &amp; Matériel →{' '}
            <Pill tone="accent">5</Pill> Accès et Offboarding au fil des arrivées et départs.
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 36 — OUTILS & KITS D'ARRIVÉE PAR RÔLE
   ════════════════════════════════════════════════════════════════ */
export function Chapter36OutilsTemplates() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-36">
        <SectionTitle
          step="36"
          eyebrow="Catalogue & onboarding"
          title="Cataloguer vos outils et préparer les kits d'arrivée"
          description="Déclarez les logiciels utilisés dans l'entreprise, puis composez pour chaque poste un modèle (outils + niveau d'accès + matériel) que vous appliquez en un clic à chaque nouvel arrivant."
          Icon={Boxes}
          gradient={GRAD.blue} />
        

        <DocSection letter="A" Icon={PackagePlus} eyebrow="Onglet Outils" title="Ajouter un outil au catalogue" gradient={GRAD.yellow} intro={<><Ui>Ajouter un outil</Ui> ouvre un assistant en 2 étapes.</>}>
          <p className="text-[13px] text-ink-700">
            <strong>Étape 1/2 — Quel outil ajoutez-vous ?</strong> 24 outils préréglés (Microsoft 365, Google Workspace, Slack, Zoom, Teams, GitHub, GitLab, Jira, Figma, Docker, AWS, Cloudflare, Vercel, Dropbox, Salesforce, HubSpot, Shopify, Stripe, Notion, Trello, Okta, OpenAI, Anthropic…) ou la carte <Ui>Un autre outil</Ui>. Les outils déjà présents portent « Déjà au catalogue ».
          </p>
          <FieldTable
            title="Étape 2/2 — Détails"
            rows={[
            { field: "Nom de l'outil", type: 'Texte', required: true, detail: '« Indiquez le nom de l’outil ».' },
            { field: 'Catégorie', type: 'Liste', detail: 'Communication, Développement, Cloud & infrastructure, CRM & ventes, Finance & paie, Ressources humaines, Autre.' },
            { field: 'Coût de la licence', type: 'Paliers FCFA', detail: 'Non renseigné, Gratuit, 3 000, 6 000, 10 000, 15 000, 25 000, 50 000, 100 000 ou « Autre montant… ».' },
            { field: 'Connecteur API disponible', type: 'Oui / Non', detail: 'Indique si l’outil peut être synchronisé.' },
            { field: 'Couleur', type: '10 pastilles', detail: 'Couleur de l’avatar si pas de logo.' },
            { field: "Console d'administration / Site web", type: 'URL', detail: 'Liens rapides affichés sur la carte.' },
            { field: 'Réglages avancés du logo', type: 'Slug / URL', detail: 'Pour corriger un logo non trouvé.' }]
            } />
          
          <p className="text-[13px] text-ink-600">Le catalogue se filtre par catégorie ; chaque carte affiche le tag « API », le coût mensuel et les liens Administration / Site web.</p>
        </DocSection>

        <DocSection letter="B" Icon={Wand2} eyebrow="Onglet Templates de rôle" title="Kit d'arrivée par rôle" gradient={GRAD.violet}>
          <EnumList
            title="6 rôles préréglés (pré-remplissage)"
            columns={3}
            items={[
            { label: 'Développeur', desc: 'GitHub éditeur, Jira, Slack, AWS lecture, Figma lecture + MacBook Pro, écran, badge.' },
            { label: 'Commercial', desc: 'Salesforce, HubSpot, Slack, Zoom + laptop, iPhone, badge.' },
            { label: 'Ressources humaines', desc: 'Microsoft 365, Notion éditeur, Slack + laptop, badge, YubiKey.' },
            { label: 'Finance', desc: 'Stripe lecture, Microsoft 365, Slack + ThinkPad, badge, YubiKey.' },
            { label: 'Support client', desc: 'Slack, Notion lecture, Zoom + laptop, casque, téléphone.' },
            { label: 'Direction', desc: 'Accès administrateur M365, Slack, Salesforce, Stripe + MacBook Air, iPhone, YubiKey.' }]
            } />
          
          <EnumList
            title="Niveaux d'accès"
            columns={4}
            items={[
            { label: 'Lecture seule', tone: 'neutral' },
            { label: 'Utilisateur standard', tone: 'info' },
            { label: 'Éditeur', tone: 'accent' },
            { label: 'Administrateur', tone: 'danger' }]
            } />
          
          <ActionTable
            rows={[
            { action: 'Nouveau modèle', effect: 'Nom du poste, description, outils cochés + niveau, matériel par type. Tag « X dormants » si une licence inactive peut être réutilisée.' },
            { action: 'Enregistrer', effect: '« Modèle « nom » enregistré ».' },
            { action: 'Appliquer', effect: 'Choisir employé + modèle (option avec matériel) : crée tous les accès et attribue le matériel.' }]
            } />
          
        </DocSection>

        <Procedure
          title="Exemple : accueillir un nouveau développeur"
          steps={[
          <>Onglet <Ui>Templates de rôle</Ui> › <Ui>Nouveau modèle</Ui> › cliquez le rôle préréglé <strong>Développeur</strong>.</>,
          <>Si un toast indique « Non présents dans votre catalogue : … », ajoutez ces outils dans <Ui>Outils</Ui>.</>,
          <>Ajustez les niveaux, puis <Ui>Enregistrer</Ui>.</>,
          <>Le jour de l'arrivée : appliquez le modèle à l'employé avec le matériel.</>]
          }
          result="« N accès créé(s) pour ce modèle de poste » et « N équipement(s) attribué(s) » ; tout est tracé dans le registre." />
        

        <Messages
          items={[
          { tone: 'success', text: '{nom} ajouté au catalogue', when: 'Outil créé.' },
          { tone: 'error', text: 'Donnez un nom au modèle de poste', when: 'Modèle sans nom.' },
          { tone: 'error', text: 'Sélectionnez au moins un outil', when: 'Modèle vide.' },
          { tone: 'error', text: 'N attribution(s) en échec', when: 'Une partie du matériel n’a pas pu être attribuée : vérifiez dans Matériel.' }]
          } />
        
      </ChapterShell>
    </div>);

}