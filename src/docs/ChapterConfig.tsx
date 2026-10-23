import React from 'react'
import {
  SlidersHorizontal,
  Scale,
  Users2,
  Calculator,
  Percent,
  Clock,
  FileCheck2,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  CodeBlock,
  KV,
  Pill,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 03 — CONFIGURATION LÉGALE
   ════════════════════════════════════════════════════════════════ */
export function Chapter03Config() {
  return (
    <ChapterShell id="ch-03">
      <SectionTitle
        step="03"
        eyebrow="Paramètres légaux"
        title="Configurer les taux et barèmes"
        description="Les valeurs par défaut respectent la législation sénégalaise. Vous pouvez les ajuster si votre convention collective ou un texte réglementaire le requiert."
        Icon={SlidersHorizontal}
        gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)"
      />

      <div className="doc-prose">
        <p>
          La page <em>Configuration</em> regroupe toutes les valeurs utilisées
          par le moteur de calcul. Elle s'ouvre en 6 blocs colorés numérotés (A
          à F). Chaque bloc correspond à une famille de paramètres, et chaque
          chiffre est modifiable individuellement.
        </p>
      </div>

      {/* Bloc IPRES */}
      <div className="panel p-5">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
            }}
          >
            <Percent className="h-4 w-4" strokeWidth={2.6} />
          </div>
          <div>
            <div className="label-micro">Bloc B</div>
            <div className="font-display text-xl text-ink-900 leading-tight">
              IPRES — Retraite
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
          <div>
            <Pill tone="success">Tranche A</Pill>
            <div className="mt-2">
              <KV label="Cotisation salariale" value="5,6 %" />
              <KV label="Cotisation patronale" value="8,4 %" />
              <KV label="Plafond mensuel" value="63 000 F" bold />
            </div>
          </div>
          <div>
            <Pill tone="info">Tranche B (cadres)</Pill>
            <div className="mt-2">
              <KV label="Cotisation salariale" value="2,4 %" />
              <KV label="Cotisation patronale" value="3,6 %" />
              <KV label="Plafond mensuel" value="378 000 F" bold />
            </div>
          </div>
        </div>
      </div>

      {/* Bloc CSS */}
      <div className="panel p-5">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
            }}
          >
            <Percent className="h-4 w-4" strokeWidth={2.6} />
          </div>
          <div>
            <div className="label-micro">Bloc C</div>
            <div className="font-display text-xl text-ink-900 leading-tight">
              CSS — Caisse de Sécurité Sociale
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
          <div>
            <Pill tone="accent">Maladie</Pill>
            <div className="mt-2">
              <KV label="Salarié" value="0 %" />
              <KV label="Patronal" value="6 %" />
              <KV label="Plafond" value="63 000 F" bold />
            </div>
          </div>
          <div>
            <Pill tone="danger">
              Accidents du travail / Prestations familiales
            </Pill>
            <div className="mt-2">
              <KV label="Patronal AT/PF" value="3 %" bold />
              <KV label="Plafond" value="Aucun" />
            </div>
          </div>
        </div>
      </div>

      {/* Barèmes TRIMF & IR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BaremeCard
          title="TRIMF — Taxe Représentative"
          letter="D"
          icon={Calculator}
          gradient="linear-gradient(135deg, #F87171 0%, #DC2626 100%)"
          tranches={[
            ['0 — 25 000', '0 %'],
            ['25 001 — 50 000', '1 %'],
            ['50 001 — 75 000', '2 %'],
            ['75 001 — 100 000', '3 %'],
            ['Au-delà de 100 000', '5 %'],
          ]}
        />
        <BaremeCard
          title="IR — Impôt mensuel"
          letter="E"
          icon={Calculator}
          gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)"
          tranches={[
            ['0 — 41 667', '0 %'],
            ['41 668 — 83 333', '10 %'],
            ['83 334 — 166 667', '20 %'],
            ['166 668 — 291 667', '30 %'],
            ['Au-delà de 291 667', '40 %'],
          ]}
        />
      </div>

      {/* Bloc HS */}
      <div className="panel p-5">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #60A5FA 0%, #0891B2 100%)',
            }}
          >
            <Clock className="h-4 w-4" strokeWidth={2.6} />
          </div>
          <div>
            <div className="label-micro">Bloc F</div>
            <div className="font-display text-xl text-ink-900 leading-tight">
              Heures normales & majorations
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <KV label="Heures normales / semaine" value="40 h" bold />
          <KV label="Majoration HS niveau 1" value="+25 %" bold />
          <KV label="Majoration HS niveau 2" value="+50 %" bold />
        </div>
        <div className="mt-3 text-[12px] text-ink-500">
          Les 8 premières heures supplémentaires du mois sont majorées à +25 %,
          au-delà à +50 %. Le module dispose aussi d'une configuration HS
          avancée (chapitre 7).
        </div>
      </div>

      <Callout
        variant="tip"
        title="Quand modifier ces valeurs ?"
        Icon={FileCheck2}
      >
        <p>
          Les taux et plafonds sont mis à jour par le législateur sénégalais. Si
          vous lisez dans la presse spécialisée une évolution (par exemple un
          nouveau plafond IPRES), vous saisissez la nouvelle valeur et cliquez{' '}
          <Pill tone="accent">Enregistrer</Pill>. Le moteur l'applique aux{' '}
          <strong>prochains calculs</strong> — les bulletins déjà validés
          restent verrouillés.
        </p>
      </Callout>

      <Callout variant="info" title="Régime par défaut">
        <p>
          Tout en haut de la page se trouve le bloc <em>Régime par défaut</em>.
          C'est le régime qui s'applique automatiquement à un employé qui n'en a
          pas reçu un spécifique. Au début, c'est{' '}
          <Pill tone="accent">STANDARD</Pill>. Vous pouvez le remplacer plus
          tard.
        </p>
      </Callout>
    </ChapterShell>
  )
}
function BaremeCard({
  title,
  letter,
  icon: Icon,
  gradient,
  tranches,
}: {
  title: string
  letter: string
  icon: any
  gradient: string
  tranches: [string, string][]
}) {
  return (
    <div className="panel p-5">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
          style={{
            background: gradient,
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.6} />
        </div>
        <div>
          <div className="label-micro">Bloc {letter}</div>
          <div className="font-display text-lg text-ink-900 leading-tight">
            {title}
          </div>
        </div>
      </div>
      <div className="space-y-0.5">
        {tranches.map(([range, rate], i) => (
          <div
            key={i}
            className="flex items-center justify-between text-[13px] py-1.5 px-2 rounded"
            style={{
              background: i % 2 === 0 ? '#FBF9EF' : 'transparent',
            }}
          >
            <span className="font-mono text-ink-700 text-[12px]">
              {range} FCFA
            </span>
            <span className="font-display font-bold text-ink-900 tabular-nums">
              {rate}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 04 — RÈGLES DE PAIE
   ════════════════════════════════════════════════════════════════ */
export function Chapter04Regles() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-04">
        <SectionTitle
          step="04"
          eyebrow="Personnalisation absolue"
          title="Les règles de paie"
          description="Le cœur du système. Une règle, c'est un avantage (prime, indemnité) ou une retenue, accompagné des conditions précises qui déclenchent — ou empêchent — son versement."
          Icon={Scale}
          gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
        />

        <div className="doc-prose">
          <p>
            Chaque règle est <strong>indépendante</strong>. Elle a un code, un
            libellé, une catégorie, un mode de calcul, et — le plus puissant — une
            série de conditions qui décident si elle s'applique au mois en cours
            pour un employé donné. Tout est paramétrable depuis la page{' '}
            <em>Règles</em>.
          </p>
        </div>

        {/* Catégories */}
        <div>
          <div className="label-micro mb-3">Les 7 catégories disponibles</div>
          <div className="flex flex-wrap gap-2">
            {[
              ['prime_competence', 'Prime — compétence'],
              ['prime_resultat', 'Prime — résultat'],
              ['indemnite_transport', 'Indemnité — transport'],
              ['indemnite_repas', 'Indemnité — repas'],
              ['indemnite_logement', 'Indemnité — logement'],
              ['retenue', 'Retenue'],
              ['autre', 'Autre'],
            ].map(([code, label]) => (
              <div key={code} className="panel px-3 py-2 flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold text-ink-500">
                  {code}
                </span>
                <span className="text-[12px] font-semibold text-ink-800">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Modes de calcul */}
        <div>
          <div className="label-micro mb-3">Les 5 modes de calcul</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <ModeCard
              code="fixe"
              label="Montant fixe"
              desc="Un montant en FCFA, identique chaque mois."
              example="26 000 F transport"
            />
            <ModeCard
              code="pct_brut"
              label="% du brut"
              desc="Un pourcentage du salaire brut courant."
              example="10 % du brut"
            />
            <ModeCard
              code="pct_base"
              label="% du salaire de base"
              desc="Pourcentage du salaire de base mensuel."
              example="15 % du base"
            />
            <ModeCard
              code="pct_salaire_ref"
              label="% d'un salaire de référence"
              desc="Un % d'un montant repère (ex: salaire d'un poste pilote)."
              example="20 % de 500 000 F"
            />
            <ModeCard
              code="formule"
              label="Formule libre"
              desc="Pour des cas spécifiques traités par le moteur."
              example="Cas particuliers"
            />
          </div>
        </div>

        {/* Conditions */}
        <div>
          <div className="label-micro mb-3">
            Les conditions d'attribution — toutes optionnelles
          </div>
          <p className="doc-prose text-[14px] mb-4">
            C'est ici que la personnalisation devient absolue. Chaque condition
            est facultative. Vous activez seulement celles que vous voulez. Si une
            condition n'est pas remplie, la règle est rejetée pour cet employé ce
            mois-ci — avec un motif lisible (« Ancienneté insuffisante », «
            Sanction disciplinaire », etc.).
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <ConditionGroup
              title="Ancienneté"
              color="#34D399"
              items={[
                ['anciennete_min_mois', 'Employé depuis au moins N mois'],
                [
                  'anciennete_max_mois',
                  "Plafond d'ancienneté (ex: prime junior)",
                ],
              ]}
            />
            <ConditionGroup
              title="Présence"
              color="#60A5FA"
              items={[
                ['presence_min_pct', 'Taux de présence minimum (ex: 80 %)'],
                ['jours_travailles_min', 'Nombre de jours travaillés minimum'],
                [
                  'presentiel_obligatoire',
                  'Réservé aux présentiels (exclut le remote)',
                ],
              ]}
            />
            <ConditionGroup
              title="Type de contrat & poste"
              color="#FBBF24"
              items={[
                ['types_contrat', 'Liste autorisée (CDI, CDD, …)'],
                ['postes', 'Postes éligibles (Développeur, DevOps, …)'],
                ['departements', 'Départements concernés (Tech, Produit, …)'],
                ['hors_periode_essai', "Pas pendant la période d'essai"],
              ]}
            />
            <ConditionGroup
              title="Performance"
              color="#A78BFA"
              items={[
                ['score_min', "Note d'évaluation minimum (sur 5)"],
                ['kpi_atteint', "L'employé doit avoir atteint ses objectifs"],
              ]}
            />
            <ConditionGroup
              title="Période"
              color="#F472B6"
              items={[
                [
                  'mois_application',
                  "Mois où la règle s'applique (ex: trimestriel = 3, 6, 9, 12)",
                ],
              ]}
            />
            <ConditionGroup
              title="Invalidations"
              color="#F87171"
              items={[
                ['invalide_si_sanction', 'Annulée si sanction disciplinaire'],
                [
                  'invalide_si_absence_injustifiee_min',
                  'Annulée à partir de N absences injustifiées',
                ],
                [
                  'invalide_si_demission_en_cours',
                  'Annulée si démission en cours',
                ],
                ['non_cumulable_avec', 'Codes incompatibles (junior vs senior)'],
              ]}
            />
          </div>
        </div>

        {/* Prorata & modulation */}
        <Callout variant="tip" title="Moduler le montant selon la présence">
          <p>
            Trois leviers complémentaires permettent d'ajuster le montant en
            fonction du taux de présence :
          </p>
          <ul className="mt-2 space-y-1.5 text-[14px]">
            <li>
              <Pill tone="success">prorata_presence</Pill> Le montant est
              multiplié par <em>(jours travaillés ÷ jours ouvrés)</em>.
            </li>
            <li>
              <Pill tone="info">mi_prime_seuil_pct</Pill> Si la présence est
              inférieure à ce seuil, l'employé reçoit la moitié.
            </li>
            <li>
              <Pill tone="danger">zero_si_pct</Pill> En-dessous de ce seuil, la
              prime tombe à zéro. Prioritaire sur le précédent.
            </li>
          </ul>
        </Callout>

        {/* Exemple JSON */}
        <Callout
          variant="example"
          title="Exemple complet — Prime de compétence Senior"
        >
          <p>
            Voici à quoi ressemble une règle pleinement configurée, telle que
            stockée dans le système :
          </p>
          <div className="mt-3">
            <CodeBlock
              title="Règle PRIME_COMPETENCE_SENIOR"
              code={`{
    "code": "PRIME_COMPETENCE_SENIOR",
    "libelle": "Prime de compétence – senior",
    "categorie": "prime_competence",
    "mode_calcul": "pct_base",
    "pourcentage": 15.0,
    "imposable": true,
    "prorata_presence": true,
    "zero_si_pct": 25.0,
    "mi_prime_seuil_pct": 75.0,
    "conditions": {
      "anciennete_min_mois": 36,
      "presence_min_pct": 50.0,
      "hors_periode_essai": true,
      "invalide_si_sanction": true
    }
  }`}
            />
          </div>
          <p className="mt-3">
            Cette règle accorde <strong>15 % du salaire de base</strong> aux
            employés ayant <strong>au moins 3 ans</strong>
            d'ancienneté, à condition d'être{' '}
            <strong>sortis de la période d'essai</strong> et de ne pas avoir reçu
            de
            <strong> sanction disciplinaire</strong> ce mois-ci. Si leur présence
            tombe entre <strong>50 % et 75 %</strong>, ils reçoivent la moitié ;
            en-dessous de <strong>25 %</strong>, ils ne reçoivent rien.
          </p>
        </Callout>

        <Callout variant="info" title="Imposable ou exonérée ?">
          <p>
            Cochez <Pill tone="accent">Imposable</Pill> pour qu'une prime entre
            dans le brut soumis aux cotisations. Décochez pour les indemnités{' '}
            <strong>exonérées</strong> par la loi (ex: prime de transport,
            indemnité forfaitaire de repas dans les limites légales). Cochez{' '}
            <Pill tone="danger">Est une retenue</Pill> si le montant doit être{' '}
            <em>retiré</em> du net (au lieu d'être ajouté).
          </p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function ModeCard({
  code,
  label,
  desc,
  example,
}: {
  code: string
  label: string
  desc: string
  example: string
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[10px] font-bold text-ink-500 uppercase">
          {code}
        </span>
      </div>
      <div className="font-display text-base font-bold text-ink-900 leading-tight">
        {label}
      </div>
      <p className="mt-1.5 text-[12.5px] text-ink-600 leading-relaxed">
        {desc}
      </p>
      <div className="mt-3 pt-2 border-t border-ink-100 text-[11px] font-mono text-accent-700">
        → {example}
      </div>
    </div>
  )
}
function ConditionGroup({
  title,
  color,
  items,
}: {
  title: string
  color: string
  items: [string, string][]
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2 mb-3">
        <span
          className="inline-block w-[10px] h-[10px] rounded-[2px]"
          style={{
            background: color,
          }}
        />
        <span className="font-display text-base font-bold text-ink-900">
          {title}
        </span>
      </div>
      <div className="space-y-2">
        {items.map(([key, desc]) => (
          <div
            key={key}
            className="flex flex-col gap-0.5 pl-3 border-l-2 border-ink-100"
          >
            <code className="text-[11px] font-mono font-bold text-ink-700">
              {key}
            </code>
            <span className="text-[12.5px] text-ink-600 leading-snug">
              {desc}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 05 — RÉGIMES
   ════════════════════════════════════════════════════════════════ */
export function Chapter05Regimes() {
  return (
    <div className='page-specific'>
      <ChapterShell id="ch-05">
        <SectionTitle
          step="05"
          eyebrow="Profils types"
          title="Les régimes de paiement"
          description="Un régime regroupe un ensemble de règles applicables à un profil d'employé. C'est l'outil qui permet de gérer Cadres, Juniors, Stagiaires ou tout autre groupe avec leurs propres avantages."
          Icon={Users2}
          gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)"
        />

        <div className="doc-prose">
          <p>
            Au lieu d'attacher des règles directement à chaque employé, vous créez
            un <strong>régime</strong> — un conteneur nommé. Vous y assignez vos
            règles. Puis vous attribuez ce régime à chacun de vos collaborateurs.
            C'est plus simple, plus lisible, et beaucoup plus facile à maintenir.
          </p>
        </div>

        <Callout
          variant="example"
          title="Trois régimes typiques pour une PME sénégalaise"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
            <div className="panel p-4">
              <Pill tone="accent">STANDARD</Pill>
              <div className="mt-2 font-display text-base font-bold text-ink-900">
                Régime de base
              </div>
              <p className="mt-1 text-[12px] text-ink-600">
                Pour la majorité de l'équipe. Inclut transport + primes de
                compétence + résultat.
              </p>
            </div>
            <div className="panel p-4">
              <Pill tone="info">CADRE_SUPERIEUR</Pill>
              <div className="mt-2 font-display text-base font-bold text-ink-900">
                Cadres dirigeants
              </div>
              <p className="mt-1 text-[12px] text-ink-600">
                Ajoute la prime senior (15 %), un bonus excellence trimestriel, et
                active la tranche B IPRES.
              </p>
            </div>
            <div className="panel p-4">
              <Pill tone="success">STAGIAIRE</Pill>
              <div className="mt-2 font-display text-base font-bold text-ink-900">
                Stagiaires & alternants
              </div>
              <p className="mt-1 text-[12px] text-ink-600">
                Aucune prime de résultat, transport uniquement si présentiel,
                retenues spécifiques.
              </p>
            </div>
          </div>
        </Callout>

        {/* Hiérarchie de résolution */}
        <div>
          <div className="label-micro mb-3">
            Comment le moteur choisit le régime applicable
          </div>
          <div className="panel p-5">
            <ol className="space-y-3">
              <ResolutionStep
                num="1"
                title="Régime spécifique de l'employé"
                desc="Si l'employé a un régime assigné pour la période concernée, c'est lui qui s'applique."
              />
              <ResolutionStep
                num="2"
                title="Régime par défaut de l'entreprise"
                desc="Sinon, le régime défini dans la Configuration (page Config, bloc A) s'applique."
              />
              <ResolutionStep
                num="3"
                title="Règles globales sans régime"
                desc="Enfin, en dernier recours, les règles dites « globales » (non rattachées à un régime) sont utilisées."
              />
            </ol>
          </div>
        </div>

        <Callout variant="tip" title="Mode salaire override">
          <p>
            Un régime peut imposer un <strong>mode de calcul du salaire</strong>{' '}
            différent à tous ses membres : <Pill tone="accent">fixe</Pill>{' '}
            (salaire mensuel proratisé sur les jours travaillés) ou{' '}
            <Pill tone="info">horaire</Pill> (taux horaire × heures réellement
            travaillées). Pratique pour un régime <em>Consultants</em> rémunéré à
            l'heure.
          </p>
        </Callout>

        <Callout variant="warning" title="Suppression d'un régime utilisé">
          <p>
            On ne peut pas supprimer un régime tant que des employés actifs lui
            sont assignés. Désactivez-le ou réassignez les collaborateurs d'abord.
            Cette protection évite de casser des bulletins en cours de calcul.
          </p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function ResolutionStep({
  num,
  title,
  desc,
}: {
  num: string
  title: string
  desc: string
}) {
  return (
    <li className="flex items-start gap-3">
      <div
        className="h-7 w-7 rounded-md flex items-center justify-center font-mono font-bold text-white text-[12px] shrink-0 shadow-flat"
        style={{
          background: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)',
        }}
      >
        {num}
      </div>
      <div>
        <div className="font-display text-base font-bold text-ink-900 leading-tight">
          {title}
        </div>
        <p className="text-[13px] text-ink-600 leading-relaxed mt-0.5">
          {desc}
        </p>
      </div>
    </li>
  )
}
