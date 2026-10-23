import React from 'react'
import { Wand2, Sparkles, ArrowRight } from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  CodeBlock,
  Pill,
  IconTile,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 14 — CAS D'USAGE AVANCÉS
   ════════════════════════════════════════════════════════════════ */
export function Chapter14Examples() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-14">
        <SectionTitle
          step="14"
          eyebrow="Pousser la personnalisation à fond"
          title="Cinq cas d'usage concrets"
          description="Des situations réelles d'entreprises sénégalaises, traduites en règles configurables. Inspirez-vous-en pour modeler votre propre politique de rémunération."
          Icon={Wand2}
          gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
        />

        <ExampleCase
          num="1"
          title="Récompenser l'ancienneté chez les développeurs"
          gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
          context={
            <>
              Vous avez une équipe Tech et vous voulez fidéliser vos seniors. Vous
              décidez d'accorder une
              <strong> prime de 15 %</strong> du salaire de base à ceux qui ont au
              moins <strong>3 ans d'ancienneté</strong>, sont{' '}
              <strong>en CDI</strong>, sortis de la période d'essai, et dont la{' '}
              <strong>présence reste sérieuse</strong>. Si quelqu'un a été
              sanctionné ce mois-ci, la prime ne tombe pas.
            </>
          }
          code={`{
    "code": "PRIME_TECH_SENIOR",
    "libelle": "Prime ancienneté Tech",
    "categorie": "prime_competence",
    "mode_calcul": "pct_base",
    "pourcentage": 15.0,
    "imposable": true,
    "prorata_presence": true,
    "mi_prime_seuil_pct": 75.0,
    "zero_si_pct": 25.0,
    "conditions": {
      "anciennete_min_mois": 36,
      "types_contrat": ["CDI"],
      "departements": ["Tech"],
      "hors_periode_essai": true,
      "presence_min_pct": 50.0,
      "invalide_si_sanction": true
    }
  }`}
          outcome={
            <>
              Un développeur en CDI Tech, embauché il y a 4 ans, présent à 92 % ce
              mois-ci → reçoit
              <strong> 15 % du base intégral</strong>. Un autre, présent à
              seulement 60 % → reçoit la <strong>moitié</strong>. Un troisième,
              sanctionné ce mois → <strong>rien</strong>.
            </>
          }
        />

        <ExampleCase
          num="2"
          title="Bonus excellence trimestriel — la carotte du résultat"
          gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)"
          context={
            <>
              Vous voulez célébrer les meilleurs profils, mais seulement quatre
              fois par an. Un
              <strong> bonus fixe de 50 000 FCFA</strong> au mois 3, 6, 9 et 12,
              pour ceux qui ont
              <strong> un score d'évaluation ≥ 4,5/5</strong>, ont{' '}
              <strong>atteint leurs KPI</strong>, et affichent{' '}
              <strong>95 % de présence</strong> minimum.
            </>
          }
          code={`{
    "code": "BONUS_EXCELLENCE",
    "libelle": "Bonus excellence trimestriel",
    "categorie": "prime_resultat",
    "mode_calcul": "fixe",
    "montant_fixe": 50000.0,
    "imposable": true,
    "conditions": {
      "score_min": 4.5,
      "kpi_atteint": true,
      "presence_min_pct": 95.0,
      "mois_application": [3, 6, 9, 12]
    }
  }`}
          outcome={
            <>
              Sur les autres mois (janvier, février, avril…), cette règle reste
              désactivée même si l'employé remplit tous les critères. Seuls mars,
              juin, septembre et décembre déclenchent le bonus.
            </>
          }
        />

        <ExampleCase
          num="3"
          title="Indemnité repas — uniquement si présence sur site"
          gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
          context={
            <>
              Vous accordez une indemnité de repas, mais elle n'a de sens que si
              l'employé est physiquement au bureau. Vous voulez l'exclure pour les
              télétravailleurs (qui mangent chez eux) et la
              <strong> proratiser sur les jours travaillés</strong>.
            </>
          }
          code={`{
    "code": "INDEMNITE_REPAS_PRESENCE",
    "libelle": "Indemnité repas — présentiel",
    "categorie": "indemnite_repas",
    "mode_calcul": "fixe",
    "montant_fixe": 30000.0,
    "imposable": false,
    "prorata_presence": true,
    "conditions": {
      "presentiel_obligatoire": true,
      "jours_travailles_min": 5
    }
  }`}
          outcome={
            <>
              Cette indemnité est <Pill tone="success">non imposable</Pill>{' '}
              (exonérée de cotisations dans les limites légales). Elle est{' '}
              <strong>multipliée par le ratio de présence</strong> : un employé
              présent 15 jours sur 22 reçoit <code>30 000 × 15/22</code>.
            </>
          }
        />

        <ExampleCase
          num="4"
          title="Régime Consultants — paie à l'heure"
          gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)"
          context={
            <>
              Vous embauchez occasionnellement des consultants payés{' '}
              <strong>à l'heure travaillée</strong>
              (et non pas à un salaire mensuel fixe). Vous créez un régime dédié
              qui change le mode de calcul pour ces profils, sans toucher au reste
              de l'équipe.
            </>
          }
          code={`{
    "code": "REGIME_CONSULTANTS",
    "libelle": "Consultants horaires",
    "description": "Consultants payés à l'heure réelle effectuée",
    "mode_salaire_override": "horaire",
    "actif": true
  }

  // Puis, sur la fiche de chaque consultant :
  {
    "mode_salaire": "horaire",
    "taux_horaire": 8000
  }`}
          outcome={
            <>
              Le moteur calcule le salaire de base comme{' '}
              <code>taux_horaire × heures normales du mois</code>. Les heures
              supplémentaires gardent leur traitement majoré standard. Le reste du
              flux (cotisations, net) ne change pas.
            </>
          }
        />

        <ExampleCase
          num="5"
          title="Retenue automatique sur absences injustifiées"
          gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
          context={
            <>
              Vous voulez décourager les absences non communiquées. Au-delà de 2
              jours d'absences injustifiées dans le mois, vous appliquez{' '}
              <strong>une retenue forfaitaire</strong> de
              <strong> 25 000 FCFA</strong>. En-dessous de 2 jours, rien ne
              s'applique.
            </>
          }
          code={`{
    "code": "RETENUE_ABS_INJUSTIFIEES",
    "libelle": "Retenue absences injustifiées",
    "categorie": "retenue",
    "mode_calcul": "fixe",
    "montant_fixe": 25000.0,
    "est_deduction": true,
    "imposable": false,
    "conditions": {
      "invalide_si_absence_injustifiee_min": 0,
      "presence_min_pct": 0
    }
  }`}
          outcome={
            <>
              Astuce : utilisez le <strong>contexte du mois</strong> au moment de
              calculer le bulletin pour indiquer le nombre d'absences
              injustifiées. Cette retenue n'est imposable d'aucune manière (cochée{' '}
              <Pill tone="danger">Est une retenue</Pill>) : elle se retire du net
              à payer.
            </>
          }
        />

        <Callout variant="tip" title="Combinez, dupliquez, expérimentez">
          <p>
            Toutes ces règles peuvent coexister. Vous pouvez créer une dizaine de
            primes et d'indemnités, les regrouper dans des régimes différents
            (Cadre, Tech, Commercial, Stagiaire), et laisser le moteur orchestrer
            le tout. Et si un cas ne vous va plus : un clic suffit pour le
            désactiver — sans rien casser des bulletins déjà validés.
          </p>
        </Callout>

        {/* Closing */}
        <div
          className="panel p-6 lg:p-8 relative overflow-hidden mt-4"
          style={{
            background:
              'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFF8D6 100%)',
          }}
        >
          <div className="absolute inset-0 pointer-events-none opacity-50 dot-grid" />
          <div
            className="absolute -bottom-16 -right-16 h-60 w-60 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(245,197,24,0.5) 0%, transparent 70%)',
            }}
          />
          <div className="relative">
            <IconTile
              Icon={Sparkles}
              gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
              size="lg"
            />
            <h3 className="font-display text-3xl text-ink-900 leading-tight mt-4 max-w-2xl">
              Vous voilà{' '}
              <em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">prêt</span>
                <span
                  className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(245,197,24,0.45) 0%, rgba(245,197,24,0.15) 100%)',
                  }}
                />
              </em>{' '}
              à piloter une paie qui vous ressemble.
            </h3>
            <p className="mt-3 max-w-2xl text-[14px] text-ink-600 leading-relaxed">
              Cette documentation reste accessible à tout moment depuis le menu
              principal. Revenez-y quand une nouvelle règle vous vient à l'esprit,
              ou quand vous souhaitez vérifier un détail légal. Le module évolue
              avec vous.
            </p>
            <div className="mt-5 flex items-center gap-2 text-[12px] font-mono uppercase tracking-wider text-ink-500">
              <span>Fin du guide</span>
              <ArrowRight className="h-3 w-3" strokeWidth={3} />
              <span className="text-ink-900 font-bold">Bonne paie.</span>
            </div>
          </div>
        </div>
      </ChapterShell>
    </div>
  )
}
function ExampleCase({
  num,
  title,
  gradient,
  context,
  code,
  outcome,
}: {
  num: string
  title: string
  gradient: string
  context: React.ReactNode
  code: string
  outcome: React.ReactNode
}) {
  return (
    <div className="panel overflow-hidden">
      <div
        className="relative px-6 py-4 border-b border-ink-200 flex items-center gap-3"
        style={{
          background: 'linear-gradient(180deg, #FBF9EF 0%, #FFFFFF 100%)',
        }}
      >
        <div
          className="h-10 w-10 rounded-md flex items-center justify-center font-display text-xl font-bold text-white shadow-raise shrink-0"
          style={{
            background: gradient,
          }}
        >
          {num}
        </div>
        <div className="min-w-0 flex-1">
          <div className="label-micro">Cas n°{num}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">
            {title}
          </div>
        </div>
      </div>
      <div className="p-6 grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div>
            <div className="label-micro mb-2">Contexte</div>
            <p className="doc-prose text-[13.5px]">{context}</p>
          </div>
          <div>
            <div className="label-micro mb-2">Résultat attendu</div>
            <p className="doc-prose text-[13.5px]">{outcome}</p>
          </div>
        </div>
        <div className="lg:col-span-3">
          <div className="label-micro mb-2">Configuration de la règle</div>
          <CodeBlock title="Saisi dans la page Règles" code={code} />
        </div>
      </div>
    </div>
  )
}
