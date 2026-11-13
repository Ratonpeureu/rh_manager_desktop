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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 23 — IMPORTER VOS EMPLOYÉS
   ════════════════════════════════════════════════════════════════ */
export function Chapter23Import() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-23">
        <SectionTitle
          step="23"
          eyebrow={tt("Données · Import")}
          title={tt("Importer vos employés en masse")}
          description={tt("Migrez votre effectif existant en une fois : depuis un fichier Excel, CSV ou JSON, ou directement depuis votre ancienne base de données (MySQL, PostgreSQL, MariaDB, SQL Server, Oracle, MongoDB), y compris à travers un tunnel SSH.")}
          Icon={DatabaseZap}
          gradient={GRAD.indigo} />
        

        <WhereToFind path={['Paramètres', 'Import avancé — Base de données externe']} route="/app/import" />

        <EnumList
          title={tt("Étape 1 — Choisir la source (8 tuiles)")}
          columns={4}
          items={[
          { label: tt("Fichier"), desc: tt("Excel / CSV / JSON") },
          { label: tt("MySQL"), desc: tt("Relationnel · port 3306") },
          { label: tt("PostgreSQL"), desc: tt("Relationnel · port 5432") },
          { label: tt("MariaDB"), desc: tt("Relationnel · port 3306") },
          { label: tt("SQL Server"), desc: tt("Relationnel · port 1433") },
          { label: tt("Oracle"), desc: tt("Relationnel · port 1521") },
          { label: tt("MongoDB"), desc: tt("NoSQL") },
          { label: tt("SSH Tunnel"), desc: tt("Avancé : base derrière un serveur") }]
          } />
        

        <DocSection letter="A" Icon={FileUp} eyebrow={tt("Mode Fichier")} title={tt("Téléverser un fichier")} gradient={GRAD.green}>
          <p className="text-[13.5px] text-ink-700">{tt("Formats acceptés :")}{" "}<Pill tone="success">{tt("Excel .xlsx .xls")}</Pill> <Pill tone="info">{tt("CSV .csv")}</Pill>{' '}
            <Pill tone="accent">{tt("JSON .json")}</Pill>{tt(". Glissez le fichier dans la zone ou cliquez « parcourez ». Le nom, la taille (Ko) et l'extension s'affichent ;")}{" "}<Ui>{tt("Retirer le fichier")}</Ui>{" "}{tt("pour changer.")}</p>
          <ActionTable
            rows={[
            { action: 'Importer le fichier', effect: 'Lance l’import. Résultat : « N ligne(s) importée(s) ».' },
            { action: 'Réinitialiser', effect: 'Vide la sélection.' }]
            } />
          
        </DocSection>

        <DocSection letter="B" Icon={Server} eyebrow={tt("Mode SQL")} title={tt("Connexion MySQL, PostgreSQL, MariaDB, SQL Server, Oracle")} gradient={GRAD.blue}>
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
          
          <StatusFlow linear title={tt("État de connexion")} states={[{ label: tt("Non testé"), tone: 'neutral', desc: tt("Aucun test lancé.") }, { label: tt("Connecté"), tone: 'success', desc: tt("Identifiants valides.") }, { label: tt("Échec"), tone: 'danger', desc: tt("Vérifiez hôte, port, pare-feu.") }]} />
        </DocSection>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <DocSection letter="C" Icon={Leaf} eyebrow={tt("Mode MongoDB")} title={tt("Connexion MongoDB")} gradient={GRAD.green}>
            <FieldTable
              rows={[
              { field: 'URI de connexion', type: 'Masqué', required: true, detail: 'mongodb:// ou mongodb+srv://' },
              { field: 'Base', type: 'Texte', detail: 'Nom de la base.' },
              { field: 'Collection', type: 'Texte', required: true, detail: 'Collection des employés.' }]
              } />
            
          </DocSection>
          <DocSection letter="D" Icon={KeyRound} eyebrow={tt("Mode SSH")} title={tt("Via tunnel SSH")} gradient={GRAD.ink}>
            <p className="text-[13px] text-ink-700 leading-relaxed">
              <strong>{tt("Serveur SSH")}</strong>{" "}{tt(": hôte, port (22), utilisateur, mot de passe")}{" "}<em>ou</em>{" "}{tt("clé privée PEM.")}{" "}<strong>{tt("Base derrière le tunnel")}</strong>{" "}{tt(": type, hôte vu depuis le serveur (127.0.0.1 par défaut), port, identifiants, base, table ou requête.")}{" "}<Ui>{tt("Tester le tunnel")}</Ui>{" "}{tt("→ « Tunnel SSH actif », puis")}{" "}<Ui>{tt("Importer")}</Ui>.
            </p>
          </DocSection>
        </div>

        <Procedure
          title={tt("Exemple : migrer depuis l'ancien logiciel (PostgreSQL)")}
          steps={[
          <>{tt("Cliquez la tuile")}{" "}<strong>{tt("PostgreSQL")}</strong>{" "}{tt("(port 5432 pré-rempli).")}</>,
          <>{tt("Renseignez hôte, utilisateur, mot de passe et base.")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Tester")}</Ui>{" "}{tt(": l'état doit indiquer")}{" "}<Pill tone="success">{tt("Connecté")}</Pill>.</>,
          <>{tt("Saisissez la requête")}{" "}<code className="inline">SELECT * FROM personnel WHERE actif = true</code>.</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Aperçu")}</Ui>{" "}{tt("et contrôlez les colonnes affichées dans le tableau Résultat.")}</>,
          <>{tt("Cliquez")}{" "}<Ui>{tt("Importer")}</Ui>.</>]
          }
          result="« N ligne(s) importée(s) » ; les employés apparaissent dans le module Employés. Complétez ensuite les fiches (paiement, horaires)." />
        

        <Messages
          items={[
          { tone: 'error', text: tt("Sélectionnez un fichier"), when: 'Import lancé sans fichier.' },
          { tone: 'error', text: tt("Indiquez une table ou une requête"), when: 'Aperçu sans table ni requête.' },
          { tone: 'success', text: tt("Connexion réussie"), when: 'Test SQL OK (MongoDB : « Connexion MongoDB réussie »).' },
          { tone: 'success', text: tt("Import terminé"), when: 'Ou « N ligne(s) importée(s) » / « N document(s) importé(s) ».' },
          { tone: 'error', text: tt("Échec de l'import"), when: 'Colonnes non reconnues ou connexion interrompue. Lisez le détail, corrigez et relancez.' }]
          } />
        

        <Callout variant="security" title={tt("Vos identifiants ne sont jamais conservés")} Icon={Table2}>
          <p>{tt("Hôte, mots de passe et clés SSH servent uniquement le temps de la requête. Utilisez de préférence un compte de base de données en")}{" "}<strong>{tt("lecture seule")}</strong>{" "}{tt("créé pour la migration.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}