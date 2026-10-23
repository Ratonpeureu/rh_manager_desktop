import React from 'react';
import { LayoutDashboard, Radio, Map as MapIcon, Users, BellRing, RefreshCw } from 'lucide-react';
import { ChapterShell, SectionTitle, Callout, Pill } from '@/components/ui/Primitives';
import {
  GRAD,
  Ui,
  WhereToFind,
  DocSection,
  KpiDoc,
  ActionTable,
  EnumList,
  Procedure } from
'./DocBlocks';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 17 — TABLEAU DE BORD
   ════════════════════════════════════════════════════════════════ */
export function Chapter17Dashboard() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-17">
        <SectionTitle
          step="17"
          eyebrow="Vue en direct"
          title="Le tableau de bord, votre poste de pilotage"
          description="Première page après connexion. Elle répond à une seule question : qui est là, que se passe-t-il aujourd'hui, et y a-t-il quelque chose d'urgent ? Les données se synchronisent automatiquement toutes les 30 secondes."
          Icon={LayoutDashboard}
          gradient={GRAD.yellow} />
        

        <WhereToFind path={['Menu', 'Tableau de bord']} route="/app" />

        <div className="doc-prose">
          <p>
            L'en-tête affiche le badge <Pill tone="success">Tableau de bord · en direct</Pill>{' '}
            (point clignotant), la date du jour en toutes lettres et deux raccourcis :{' '}
            <Ui>Pointage</Ui> (ouvre la station de badgeage) et <Ui>Agenda</Ui> (ouvre le
            calendrier). <strong>Vous n'avez rien à rafraîchir</strong> : la page se met à jour seule.
          </p>
        </div>

        <KpiDoc
          items={[
          { label: 'Effectif total', desc: 'Nombre d’employés inscrits dans l’entreprise.' },
          { label: 'En service', desc: 'Employés ayant pointé leur arrivée et actuellement en poste.' },
          { label: 'En pause', desc: 'Employés ayant pointé un début de pause non encore terminée.' },
          { label: 'Absents', desc: 'Employés qui n’ont pas encore pointé aujourd’hui.' }]
          } />
        

        <DocSection
          letter="A"
          Icon={Radio}
          eyebrow="Veilleuse · Agenda"
          title="Le défilant des prochains événements"
          gradient={GRAD.violet}
          intro="Un carrousel présente les 8 prochains événements non expirés de votre agenda. Il change de carte toutes les 4,5 secondes et se met en pause au survol de la souris.">
          
          <ActionTable
            rows={[
            { action: 'Précédent / Suivant', effect: 'Passe manuellement à l’événement précédent ou suivant.' },
            { action: 'Pause / Lecture', effect: 'Arrête ou relance la rotation automatique.' },
            { action: 'Points de pagination', effect: 'Accès direct à un événement précis.' },
            { action: 'Ouvrir', effect: 'Ouvre le calendrier complet (chapitre 19).' },
            { action: 'Aller à l’agenda', effect: <>Visible si aucun événement : « Pas d'événement à l'horizon ».</> }]
            } />
          
          <p className="text-[13px] text-ink-600">
            Chaque carte affiche le type (Rendez-vous, Entretien RH, Entretien IA, Rappel, Mémo, Note,
            Appel, Visio, Tâche, Autre), la date, l'heure ou « Toute la journée », le titre et la
            description. Le pied de carte <strong>Dernier ajout</strong> rappelle l'événement le plus
            récemment créé.
          </p>
        </DocSection>

        <DocSection
          letter="B"
          Icon={MapIcon}
          eyebrow="Vue terrain"
          title="Présence par Directions & Services"
          gradient={GRAD.green}
          intro="Une carte (OpenStreetMap) et la liste des structures actives (voir chapitre 30) avec la présence de leurs agents.">
          
          <EnumList
            title="Lecture d'une carte de structure"
            columns={3}
            items={[
            { label: 'En-tête', desc: 'Nom, code, région, nombre de services et d’agents.' },
            { label: 'Taux de présence', desc: 'Pourcentage d’agents présents.' },
            { label: 'Barre en 3 segments', desc: 'Vert = en service · Ambre = en pause · Rouge = absents.' },
            { label: '≥ 75 %', tone: 'success', desc: 'Structure bien couverte.' },
            { label: '40 – 74 %', tone: 'accent', desc: 'Couverture partielle.' },
            { label: '< 40 %', tone: 'danger', desc: 'Couverture faible, à vérifier.' }]
            } />
          
          <p className="text-[13px] text-ink-600">
            Cliquez une structure pour centrer la carte sur elle. <Ui>Actualiser</Ui> force le
            rechargement (sinon automatique toutes les 30 s). Si rien n'apparaît : « Aucun DEC &amp; SRV
            actif » — créez vos structures dans <em>Gestion des Directions &amp; Services</em>.
          </p>
        </DocSection>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <DocSection
              letter="C"
              Icon={Users}
              eyebrow="Présence du jour"
              title="Qui est là, qui est en pause"
              gradient={GRAD.blue}>
              
              <EnumList
                title="Les 3 groupes"
                columns={3}
                items={[
                { label: 'En service', tone: 'success', desc: 'Heure d’arrivée affichée.' },
                { label: 'Pause', tone: 'accent', desc: 'Pause en cours.' },
                { label: 'Hors service', tone: 'neutral', desc: '« En attente de pointage » ou parti.' }]
                } />
              
              <p className="text-[13px] text-ink-600">
                5 lignes par groupe, puis « +N autres… ». Cliquez un nom pour ouvrir sa fiche.{' '}
                <Ui>Voir tous</Ui> ouvre la liste des employés.
              </p>
            </DocSection>
          </div>
          <DocSection letter="D" Icon={BellRing} eyebrow="Alertes" title="Signaux du jour" gradient={GRAD.red}>
            <p className="text-[13px] text-ink-600 leading-relaxed">
              Les 6 dernières alertes : <Pill tone="danger">absence</Pill>{' '}
              <Pill tone="accent">retard</Pill> <Pill tone="info">info</Pill>. Compteurs
              « Aujourd'hui » et « Non lues ». <Ui>Toutes</Ui> ouvre le centre de notifications
              (chapitre 28).
            </p>
          </DocSection>
        </div>

        <Procedure
          title="Exemple : votre routine de 9 h 00"
          steps={[
          <>Ouvrez le tableau de bord : lisez <strong>Absents</strong>. Le chiffre est élevé ?</>,
          <>Dans <em>Présence du jour</em>, parcourez le groupe <Pill tone="danger">Hors service</Pill> pour identifier les personnes « En attente de pointage ».</>,
          <>Consultez les <strong>Alertes</strong> : les retards et absences répétées y remontent selon vos règles de notification.</>,
          <>Pour un employé qui a oublié de pointer, cliquez <Ui>Pointage</Ui> et utilisez la saisie manuelle par matricule (chapitre 18).</>,
          <>Pour une absence à formaliser, ouvrez le module <em>Disciplinaire</em> et envoyez une « Justification d'absence » (chapitre 26).</>]
          }
          result="en moins de 3 minutes, la présence du jour est contrôlée et les écarts sont traités." />
        

        <Callout variant="info" title="Rafraîchissement automatique" Icon={RefreshCw}>
          <p>
            Indicateurs, présence, structures et agenda se mettent à jour toutes les 30 secondes. Si
            un chiffre semble figé, vérifiez votre connexion internet puis rechargez la page.
          </p>
        </Callout>
      </ChapterShell>
    </div>);

}