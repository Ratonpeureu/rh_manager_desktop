import React from 'react';
import { DatabaseZap, FileUp, Server, Leaf, KeyRound, Table2 } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  FieldTable,
  ActionTable,
  EnumList,
  StatusFlow,
  Procedure,
  Messages } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 23 — IMPORTER VOS EMPLOYÉS
   ════════════════════════════════════════════════════════════════ */
export function Chapter23Import() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-23">
        <SectionTitle
          step="23"
          eyebrow="Données · Import"
          title="Importer vos employés en masse"
          description="Migrez votre effectif existant en une fois : depuis un fichier Excel, CSV ou JSON, ou directement depuis votre ancienne base de données (MySQL, PostgreSQL, MariaDB, SQL Server, Oracle, MongoDB), y compris à travers un tunnel SSH."
          Icon={DatabaseZap}
          gradient={GRAD.indigo} />
        

        <WhereToFind path={['Paramètres', 'Import avancé — Base de données externe']} route="/app/import" />

        <EnumList
          title="Étape 1 — Choisir la source (8 tuiles)"
          columns={4}
          items={[
          { label: 'Fichier', desc: 'Excel / CSV / JSON' },
          { label: 'MySQL', desc: 'Relationnel · port 3306' },
          { label: 'PostgreSQL', desc: 'Relationnel · port 5432' },
          { label: 'MariaDB', desc: 'Relationnel · port 3306' },
          { label: 'SQL Server', desc: 'Relationnel · port 1433' },
          { label: 'Oracle', desc: 'Relationnel · port 1521' },
          { label: 'MongoDB', desc: 'NoSQL' },
          { label: 'SSH Tunnel', desc: 'Avancé : base derrière un serveur' }]
          } />
        

        <DocSection letter="A" Icon={FileUp} eyebrow="Mode Fichier" title="Téléverser un fichier" gradient={GRAD.green}>
          <p className="text-[13.5px] text-ink-700">
            Formats acceptés : <Pill tone="success">Excel .xlsx .xls</Pill> <Pill tone="info">CSV .csv</Pill>{' '}
            <Pill tone="accent">JSON .json</Pill>. Glissez le fichier dans la zone ou cliquez « parcourez ».
            Le nom, la taille (Ko) et l'extension s'affichent ; <Ui>Retirer le fichier</Ui> pour changer.
          </p>
          <ActionTable
            rows={[
            { action: 'Importer le fichier', effect: 'Lance l’import. Résultat : « N ligne(s) importée(s) ».' },
            { action: 'Réinitialiser', effect: 'Vide la sélection.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Server} eyebrow="Mode SQL" title="Connexion MySQL, PostgreSQL, MariaDB, SQL Server, Oracle" gradient={GRAD.blue}>
          <FieldTable
            rows={[
            { field: 'Hôte', type: 'Texte', required: true, detail: 'Adresse du serveur de base de données.' },
            { field: 'Port', type: 'Nombre', required: true, detail: 'Pré-rempli selon le moteur.' },
            { field: 'Utilisateur / Mot de passe', type: 'Texte', required: true, detail: 'Compte en lecture seule conseillé.' },
            { field: 'Base de données', type: 'Texte', required: true, detail: 'Ex. rh_db' },
            { field: 'Table', type: 'Texte', detail: 'Ex. employes' },
            { field: 'Requête SQL', type: 'Texte long', detail: 'Prend le pas sur la table si renseignée (ex. sélectionner uniquement les actifs).' }]
            } />
          
          <ActionTable
            rows={[
            { action: 'Tester', effect: 'Vérifie la connexion. L’état passe de « Non testé » à « Connecté » ou « Échec ».' },
            { action: 'Aperçu', effect: 'Affiche les premières lignes (8 colonnes, 50 lignes max). Exige une table ou une requête.' },
            { action: 'Importer', effect: 'Importe les lignes dans votre base employés.' }]
            } />
          
          <StatusFlow linear title="État de connexion" states={[{ label: 'Non testé', tone: 'neutral', desc: 'Aucun test lancé.' }, { label: 'Connecté', tone: 'success', desc: 'Identifiants valides.' }, { label: 'Échec', tone: 'danger', desc: 'Vérifiez hôte, port, pare-feu.' }]} />
        </DocSection>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <DocSection letter="C" Icon={Leaf} eyebrow="Mode MongoDB" title="Connexion MongoDB" gradient={GRAD.green}>
            <FieldTable
              rows={[
              { field: 'URI de connexion', type: 'Masqué', required: true, detail: 'mongodb:// ou mongodb+srv://' },
              { field: 'Base', type: 'Texte', detail: 'Nom de la base.' },
              { field: 'Collection', type: 'Texte', required: true, detail: 'Collection des employés.' }]
              } />
            
          </DocSection>
          <DocSection letter="D" Icon={KeyRound} eyebrow="Mode SSH" title="Via tunnel SSH" gradient={GRAD.ink}>
            <p className="text-[13px] text-ink-700 leading-relaxed">
              <strong>Serveur SSH</strong> : hôte, port (22), utilisateur, mot de passe <em>ou</em> clé
              privée PEM. <strong>Base derrière le tunnel</strong> : type, hôte vu depuis le serveur
              (127.0.0.1 par défaut), port, identifiants, base, table ou requête.{' '}
              <Ui>Tester le tunnel</Ui> → « Tunnel SSH actif », puis <Ui>Importer</Ui>.
            </p>
          </DocSection>
        </div>

        <Procedure
          title="Exemple : migrer depuis l'ancien logiciel (PostgreSQL)"
          steps={[
          <>Cliquez la tuile <strong>PostgreSQL</strong> (port 5432 pré-rempli).</>,
          <>Renseignez hôte, utilisateur, mot de passe et base.</>,
          <>Cliquez <Ui>Tester</Ui> : l'état doit indiquer <Pill tone="success">Connecté</Pill>.</>,
          <>Saisissez la requête <code className="inline">SELECT * FROM personnel WHERE actif = true</code>.</>,
          <>Cliquez <Ui>Aperçu</Ui> et contrôlez les colonnes affichées dans le tableau Résultat.</>,
          <>Cliquez <Ui>Importer</Ui>.</>]
          }
          result="« N ligne(s) importée(s) » ; les employés apparaissent dans le module Employés. Complétez ensuite les fiches (paiement, horaires)." />
        

        <Messages
          items={[
          { tone: 'error', text: 'Sélectionnez un fichier', when: 'Import lancé sans fichier.' },
          { tone: 'error', text: 'Indiquez une table ou une requête', when: 'Aperçu sans table ni requête.' },
          { tone: 'success', text: 'Connexion réussie', when: 'Test SQL OK (MongoDB : « Connexion MongoDB réussie »).' },
          { tone: 'success', text: 'Import terminé', when: 'Ou « N ligne(s) importée(s) » / « N document(s) importé(s) ».' },
          { tone: 'error', text: "Échec de l'import", when: 'Colonnes non reconnues ou connexion interrompue. Lisez le détail, corrigez et relancez.' }]
          } />
        

        <Callout variant="security" title="Vos identifiants ne sont jamais conservés" Icon={Table2}>
          <p>
            Hôte, mots de passe et clés SSH servent uniquement le temps de la requête. Utilisez de
            préférence un compte de base de données en <strong>lecture seule</strong> créé pour la migration.
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}