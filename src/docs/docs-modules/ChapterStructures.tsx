import React from 'react';
import { Building, MapPinned, List, FileScan, Library, UserSquare } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  FieldTable,
  ActionTable,
  StatusFlow,
  KpiDoc,
  Procedure } from
'./DocBlocks';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 30 — DIRECTIONS & SERVICES
   ════════════════════════════════════════════════════════════════ */
export function Chapter30Structures() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-30">
        <SectionTitle
          step="30"
          eyebrow={tt("Services & Directions")}
          title={tt("Gérer vos Directions et Services")}
          description={tt("Déclarez chaque structure de l'organisation (direction, service, centre) avec sa localisation GPS, sa superficie, sa région et ses agents. Elles alimentent la carte de présence du tableau de bord.")}
          Icon={Building}
          gradient={GRAD.green} />
        

        <WhereToFind path={['Menu', 'Directions & Services']} />

        <KpiDoc
          items={[
          { label: tt("Services affichés"), desc: tt("Selon les filtres actifs.") },
          { label: tt("Régions"), desc: tt("Régions couvertes.") },
          { label: tt("Géolocalisés"), desc: tt("Structures visibles sur la carte.") },
          { label: tt("Superficie cumulée"), desc: tt("Surface totale en hectares.") }]
          } />
        

        <DocSection letter="A" Icon={MapPinned} eyebrow={tt("Cartographie des Directions")} title={tt("La carte")} gradient={GRAD.blue}>
          <ActionTable
            rows={[
            { action: 'Plan (OSM) / Satellite', effect: 'Fond de carte.' },
            { action: 'Superficies (n)', effect: 'Calque : rectangle proportionnel à la superficie. Clic = sélection.' },
            { action: 'Centres DR (n)', effect: 'Calque : marqueur avec intitulé, sigle, code, localité et lien « Ouvrir le détail ».' },
            { action: 'Rafraîchir', effect: 'Recharge la carte.' }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("Une structure géolocalisée sans superficie n'affiche que son marqueur (mention en bas de carte).")}</p>
        </DocSection>

        <DocSection letter="B" Icon={List} eyebrow={tt("Liste des Directions")} title={tt("Filtrer et gérer")} gradient={GRAD.yellow}>
          <FieldTable
            title={tt("Filtres")}
            rows={[
            { field: 'Région', type: 'Liste', detail: '« Toutes les régions ».' },
            { field: 'Type de centre', type: 'Liste', detail: '« Tous les types ».' },
            { field: 'Statut', type: 'Liste', detail: 'Actifs uniquement / Tous.' }]
            } />
          
          <ActionTable
            title={tt("Carte d'une structure")}
            rows={[
            { action: 'Lecture', effect: <>{tt("Intitulé, sigle · code,")}{" "}<Pill tone="success">{tt("Actif")}</Pill>/<Pill tone="danger">{tt("Inactif")}</Pill>{tt(", commune / département / région, type de centre, superficie (ha), GEA, filières. Le fond reprend la première photo.")}</> },
            { action: 'Nouveau Service / Créer une Structure', effect: 'Ouvre le formulaire de création.' },
            { action: 'Détail', effect: 'Panneau latéral complet (services, agents, médias).' },
            { action: 'Modifier', effect: 'Ouvre le formulaire pré-rempli.' },
            { action: 'Corbeille', effect: '« Supprimer le DR « … » ? » puis suppression.', danger: true }]
            } />
          
        </DocSection>

        <Procedure
          title={tt("Exemple : déclarer une nouvelle direction régionale")}
          steps={[
          <>{tt("Cliquez")}{" "}<Ui>{tt("Nouveau Service")}</Ui>.</>,
          <>{tt("Renseignez intitulé, sigle, code, région, département, commune, type de centre, coordonnées GPS et superficie.")}</>,
          <>{tt("Affectez les agents, enregistrez.")}</>,
          <>{tt("Vérifiez sur la carte : le marqueur et le rectangle apparaissent.")}</>]
          }
          result="la structure s'affiche aussi dans « Présence par DEC & SRV » du tableau de bord, avec le taux de présence de ses agents." />
        
      </ChapterShell>
    </div>);

}

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 31 — DIGITALISATION DES DOCUMENTS
   ════════════════════════════════════════════════════════════════ */
export function Chapter31Digitalisation() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-31">
        <SectionTitle
          step="31"
          eyebrow={tt("Documents administratifs")}
          title={tt("Digitaliser vos modèles de documents")}
          description={tt("Transformez vos modèles Word (contrats, attestations, lettres) en templates intelligents : le logiciel détecte les variables, vous prévisualisez, puis les documents sont générés automatiquement pour chaque employé.")}
          Icon={FileScan}
          gradient={GRAD.violet} />
        

        <WhereToFind path={['Menu', 'Digitalisation des documents']} />

        <KpiDoc
          items={[
          { label: tt("Templates"), desc: tt("Nombre de modèles et de catégories.") },
          { label: tt("Prêts"), desc: tt("Analysés et utilisables.") },
          { label: tt("En analyse"), desc: tt("En cours ou en attente.") },
          { label: tt("Variables"), desc: tt("Total des variables détectées.") }]
          } />
        

        <StatusFlow
          title={tt("Statut d'un template")}
          linear
          states={[
          { label: 'pending', tone: 'neutral', desc: tt("Déposé, en file d’attente.") },
          { label: 'analysing', tone: 'accent', desc: tt("Détection des variables en cours.") },
          { label: 'ready', tone: 'success', desc: tt("Prêt : utilisable pour générer et dans les Demandes RH.") },
          { label: 'error', tone: 'danger', desc: tt("Analyse échouée : vérifiez le fichier et redéposez.") }]
          } />
        

        <DocSection letter="A" Icon={Library} eyebrow={tt("Bibliothèque de templates")} title={tt("Retrouver un modèle")} gradient={GRAD.yellow}>
          <FieldTable
            title={tt("Filtres")}
            rows={[
            { field: 'Catégorie', type: 'Liste', detail: '« Toutes les catégories ».' },
            { field: 'Statut', type: 'Liste', detail: 'Tous les statuts, pending, analysing, ready, error.' },
            { field: 'Activité', type: 'Liste', detail: 'Actifs uniquement / Tous (inclut archivés).' }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("Chaque carte : nom, catégorie, statut, description, « N variable(s) », format d'origine, tag « archivé ». Cliquez")}{" "}<Ui>{tt("Ouvrir")}</Ui>{" "}{tt("pour le détail (annotation, variables, prévisualisation, génération).")}</p>
        </DocSection>

        <DocSection letter="B" Icon={UserSquare} eyebrow={tt("Documents par employé")} title={tt("Retrouver les documents générés d'un agent")} gradient={GRAD.blue}>
          <p className="text-[13px] text-ink-700">{tt("Choisissez l'employé dans « — Choisir un employé — » : la liste affiche nom du fichier, catégorie, date de création, template d'origine et statut. Cliquez une ligne pour ouvrir la visionneuse.")}</p>
        </DocSection>

        <Procedure
          title={tt("Exemple : digitaliser votre modèle de contrat CDD")}
          steps={[
          <>{tt("Cliquez")}{" "}<Ui>{tt("Digitaliser un document")}</Ui>{" "}{tt("et déposez votre fichier Word.")}</>,
          <>{tt("Attendez que le statut passe de")}{" "}<Pill tone="accent">analysing</Pill>{" "}{tt("à")}{" "}<Pill tone="success">ready</Pill> (<Ui>{tt("Rafraîchir")}</Ui>).</>,
          <>{tt("Ouvrez le template : vérifiez les variables détectées (nom, poste, salaire, dates).")}</>,
          <>{tt("Générez le contrat pour un employé, puis retrouvez-le dans « Documents par employé ».")}</>]
          }
          result="un modèle réutilisable, également disponible dans la configuration des Demandes RH (chapitre 25)." />
        

        <Callout variant="tip" title={tt("Archivez plutôt que supprimer")}>
          <p>{tt("Un template archivé n'est plus proposé mais les documents déjà générés restent consultables. Affichez-le avec « Tous (inclut archivés) ».")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}