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
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════
   CHAPITRE 17 — TABLEAU DE BORD
   ════════════════════════════════════════════════════════════════ */
export function Chapter17Dashboard() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-17">
        <SectionTitle
          step="17"
          eyebrow={tt("Vue en direct")}
          title={tt("Le tableau de bord, votre poste de pilotage")}
          description={tt("Première page après connexion. Elle répond à une seule question : qui est là, que se passe-t-il aujourd'hui, et y a-t-il quelque chose d'urgent ? Les données se synchronisent automatiquement toutes les 30 secondes.")}
          Icon={LayoutDashboard}
          gradient={GRAD.yellow} />
        

        <WhereToFind path={['Menu', 'Tableau de bord']} route="/app" />

        <div className="doc-prose">
          <p>{tt("L'en-tête affiche le badge")}{" "}<Pill tone="success">{tt("Tableau de bord · en direct")}</Pill>{" "}{tt("(point clignotant), la date du jour en toutes lettres et deux raccourcis :")}{" "}<Ui>{tt("Pointage")}</Ui>{" "}{tt("(ouvre la station de badgeage) et")}{" "}<Ui>{tt("Agenda")}</Ui>{" "}{tt("(ouvre le calendrier).")}{" "}<strong>{tt("Vous n'avez rien à rafraîchir")}</strong>{" "}{tt(": la page se met à jour seule.")}</p>
        </div>

        <KpiDoc
          items={[
          { label: tt("Effectif total"), desc: tt("Nombre d’employés inscrits dans l’entreprise.") },
          { label: tt("En service"), desc: tt("Employés ayant pointé leur arrivée et actuellement en poste.") },
          { label: tt("En pause"), desc: tt("Employés ayant pointé un début de pause non encore terminée.") },
          { label: tt("Absents"), desc: tt("Employés qui n’ont pas encore pointé aujourd’hui.") }]
          } />
        

        <DocSection
          letter="A"
          Icon={Radio}
          eyebrow={tt("Veilleuse · Agenda")}
          title={tt("Le défilant des prochains événements")}
          gradient={GRAD.violet}
          intro="Un carrousel présente les 8 prochains événements non expirés de votre agenda. Il change de carte toutes les 4,5 secondes et se met en pause au survol de la souris.">
          
          <ActionTable
            rows={[
            { action: 'Précédent / Suivant', effect: 'Passe manuellement à l’événement précédent ou suivant.' },
            { action: 'Pause / Lecture', effect: 'Arrête ou relance la rotation automatique.' },
            { action: 'Points de pagination', effect: 'Accès direct à un événement précis.' },
            { action: 'Ouvrir', effect: 'Ouvre le calendrier complet (chapitre 19).' },
            { action: 'Aller à l’agenda', effect: <>{tt("Visible si aucun événement : « Pas d'événement à l'horizon ».")}</> }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("Chaque carte affiche le type (Rendez-vous, Entretien RH, Entretien IA, Rappel, Mémo, Note, Appel, Visio, Tâche, Autre), la date, l'heure ou « Toute la journée », le titre et la description. Le pied de carte")}{" "}<strong>{tt("Dernier ajout")}</strong>{" "}{tt("rappelle l'événement le plus récemment créé.")}</p>
        </DocSection>

        <DocSection
          letter="B"
          Icon={MapIcon}
          eyebrow={tt("Vue terrain")}
          title={tt("Présence par Directions & Services")}
          gradient={GRAD.green}
          intro="Une carte (OpenStreetMap) et la liste des structures actives (voir chapitre 30) avec la présence de leurs agents.">
          
          <EnumList
            title={tt("Lecture d'une carte de structure")}
            columns={3}
            items={[
            { label: tt("En-tête"), desc: tt("Nom, code, région, nombre de services et d’agents.") },
            { label: tt("Taux de présence"), desc: tt("Pourcentage d’agents présents.") },
            { label: tt("Barre en 3 segments"), desc: tt("Vert = en service · Ambre = en pause · Rouge = absents.") },
            { label: '≥ 75 %', tone: 'success', desc: tt("Structure bien couverte.") },
            { label: '40 – 74 %', tone: 'accent', desc: tt("Couverture partielle.") },
            { label: '< 40 %', tone: 'danger', desc: tt("Couverture faible, à vérifier.") }]
            } />
          
          <p className="text-[13px] text-ink-600">{tt("Cliquez une structure pour centrer la carte sur elle.")}{" "}<Ui>{tt("Actualiser")}</Ui>{" "}{tt("force le rechargement (sinon automatique toutes les 30 s). Si rien n'apparaît : « Aucun DEC & SRV actif » — créez vos structures dans")}{" "}<em>{tt("Gestion des Directions & Services")}</em>.
          </p>
        </DocSection>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <DocSection
              letter="C"
              Icon={Users}
              eyebrow={tt("Présence du jour")}
              title={tt("Qui est là, qui est en pause")}
              gradient={GRAD.blue}>
              
              <EnumList
                title={tt("Les 3 groupes")}
                columns={3}
                items={[
                { label: tt("En service"), tone: 'success', desc: tt("Heure d’arrivée affichée.") },
                { label: tt("Pause"), tone: 'accent', desc: tt("Pause en cours.") },
                { label: tt("Hors service"), tone: 'neutral', desc: tt("« En attente de pointage » ou parti.") }]
                } />
              
              <p className="text-[13px] text-ink-600">{tt("5 lignes par groupe, puis « +N autres… ». Cliquez un nom pour ouvrir sa fiche.")}{" "}<Ui>{tt("Voir tous")}</Ui>{" "}{tt("ouvre la liste des employés.")}</p>
            </DocSection>
          </div>
          <DocSection letter="D" Icon={BellRing} eyebrow={tt("Alertes")} title={tt("Signaux du jour")} gradient={GRAD.red}>
            <p className="text-[13px] text-ink-600 leading-relaxed">{tt("Les 6 dernières alertes :")}{" "}<Pill tone="danger">absence</Pill>{' '}
              <Pill tone="accent">retard</Pill> <Pill tone="info">info</Pill>{tt(". Compteurs « Aujourd'hui » et « Non lues ».")}{" "}<Ui>{tt("Toutes")}</Ui>{" "}{tt("ouvre le centre de notifications (chapitre 28).")}</p>
          </DocSection>
        </div>

        <Procedure
          title={tt("Exemple : votre routine de 9 h 00")}
          steps={[
          <>{tt("Ouvrez le tableau de bord : lisez")}{" "}<strong>{tt("Absents")}</strong>{tt(". Le chiffre est élevé ?")}</>,
          <>{tt("Dans")}{" "}<em>{tt("Présence du jour")}</em>{tt(", parcourez le groupe")}{" "}<Pill tone="danger">{tt("Hors service")}</Pill>{" "}{tt("pour identifier les personnes « En attente de pointage ».")}</>,
          <>{tt("Consultez les")}{" "}<strong>{tt("Alertes")}</strong>{" "}{tt(": les retards et absences répétées y remontent selon vos règles de notification.")}</>,
          <>{tt("Pour un employé qui a oublié de pointer, cliquez")}{" "}<Ui>{tt("Pointage")}</Ui>{" "}{tt("et utilisez la saisie manuelle par matricule (chapitre 18).")}</>,
          <>{tt("Pour une absence à formaliser, ouvrez le module")}{" "}<em>{tt("Disciplinaire")}</em>{" "}{tt("et envoyez une « Justification d'absence » (chapitre 26).")}</>]
          }
          result="en moins de 3 minutes, la présence du jour est contrôlée et les écarts sont traités." />
        

        <Callout variant="info" title={tt("Rafraîchissement automatique")} Icon={RefreshCw}>
          <p>{tt("Indicateurs, présence, structures et agenda se mettent à jour toutes les 30 secondes. Si un chiffre semble figé, vérifiez votre connexion internet puis rechargez la page.")}</p>
        </Callout>
      </ChapterShell>
    </div>);

}