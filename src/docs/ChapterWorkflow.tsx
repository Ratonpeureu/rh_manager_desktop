import React from 'react'
import {
  Receipt,
  GitBranch,
  FileText,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Lock,
  Calculator,
  Users,
} from 'lucide-react'
import {
  ChapterShell,
  SectionTitle,
  Callout,
  Pill,
  IconTile,
  StepList,
  KV,
} from '../components/ui/Primitives'
import styles from './docs.module.css'
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 08 — CALCULER LES BULLETINS
   ════════════════════════════════════════════════════════════════ */
export function Chapter08Bulletins() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-08">
        <SectionTitle
          step="08"
          eyebrow="Génération des paies"
          title="Calculer les bulletins"
          description="Deux modes au choix : un bulletin individuel avec contexte personnalisé, ou un calcul en masse pour toute l'entreprise. Les pointages, les règles et la configuration sont assemblés par le moteur."
          Icon={Receipt}
          gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
        />

        <div className="doc-prose">
          <p>
            Depuis la page <em>Bulletins</em>, deux boutons en haut à droite
            déclenchent le calcul :<Pill tone="info">Calculer 1 bulletin</Pill>{' '}
            pour une opération ciblée, ou{' '}
            <Pill tone="accent">Calcul en masse</Pill> pour traiter l'ensemble des
            employés actifs.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="panel p-5">
            <IconTile
              Icon={Calculator}
              gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
              size="md"
            />
            <div className="mt-4 font-display text-xl font-bold text-ink-900">
              Bulletin individuel
            </div>
            <p className="mt-1.5 text-[13.5px] text-ink-600 leading-relaxed">
              Choisissez un employé, une période (AAAA-MM) et précisez le contexte
              du mois.
            </p>
            <div className="mt-4 space-y-1.5">
              <KV label="KPI atteint" value="Oui / Non" />
              <KV label="Score d'évaluation" value="0 à 5" />
              <KV label="Sanction ce mois" value="Oui / Non" />
              <KV label="Démission en cours" value="Oui / Non" />
              <KV label="En période d'essai" value="Oui / Non" />
              <KV label="Absences injustifiées" value="N jours" />
            </div>
          </div>

          <div className="panel p-5">
            <IconTile
              Icon={Users}
              gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)"
              size="md"
            />
            <div className="mt-4 font-display text-xl font-bold text-ink-900">
              Calcul en masse
            </div>
            <p className="mt-1.5 text-[13.5px] text-ink-600 leading-relaxed">
              Lance le calcul pour tous les employés actifs, ou pour une sélection
              précise. Idéal en début de cycle de paie.
            </p>
            <ul className="mt-4 space-y-2 text-[13px] text-ink-700">
              <li className="flex items-start gap-2">
                <ChevronRight
                  className="h-3.5 w-3.5 mt-0.5 text-accent-600 shrink-0"
                  strokeWidth={3}
                />
                <span>Choisissez « Tous » ou cochez les employés un à un.</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight
                  className="h-3.5 w-3.5 mt-0.5 text-accent-600 shrink-0"
                  strokeWidth={3}
                />
                <span>
                  Un récapitulatif est affiché à la fin avec le nombre de
                  bulletins générés.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight
                  className="h-3.5 w-3.5 mt-0.5 text-accent-600 shrink-0"
                  strokeWidth={3}
                />
                <span>
                  Chaque bulletin est créé en statut « brouillon » — modifiable
                  jusqu'à validation.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <Callout
          variant="info"
          title="Ce que fait le moteur de paie, étape par étape"
        >
          <StepList
            steps={[
              {
                title: 'Analyse du temps',
                body: (
                  <>
                    Lecture des pointages du mois, calcul des jours travaillés,
                    des absences, des congés, et du taux de présence.
                  </>
                ),
              },
              {
                title: 'Détermination du salaire de base',
                body: (
                  <>
                    Mode fixe : salaire proratisé selon les jours travaillés. Mode
                    horaire : taux × heures réelles.
                  </>
                ),
              },
              {
                title: 'Heures supplémentaires',
                body: (
                  <>
                    Application des tranches HS et des plafonds définis dans la
                    configuration dédiée.
                  </>
                ),
              },
              {
                title: 'Évaluation des règles',
                body: (
                  <>
                    Chaque règle est testée séparément. Les conditions sont
                    vérifiées. Les règles éligibles produisent un montant.
                  </>
                ),
              },
              {
                title: 'Calcul du brut',
                body: (
                  <>
                    Salaire de base − retenues retards + primes HS + primes
                    imposables − retenues règles.
                  </>
                ),
              },
              {
                title: 'Cotisations',
                body: (
                  <>
                    IPRES (A et B), CSS (maladie + AT/PF), TRIMF et IR sont
                    calculées selon les barèmes.
                  </>
                ),
              },
              {
                title: 'Net à payer',
                body: (
                  <>
                    Brut − cotisations salariales + indemnités exonérées + rappels
                    − avances − autres retenues.
                  </>
                ),
              },
            ]}
          />
        </Callout>

        <Callout variant="tip" title="Le contexte du mois change tout">
          <p>
            Renseigner correctement le contexte est <strong>essentiel</strong>. Si
            vous oubliez d'indiquer qu'un employé a atteint ses KPI, sa prime de
            résultat sera rejetée avec le motif « <em>KPI non atteint ce mois</em>{' '}
            ». Heureusement, vous pouvez relancer le calcul autant de fois que
            nécessaire tant que le bulletin est en brouillon.
          </p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 09 — WORKFLOW DE VALIDATION
   ════════════════════════════════════════════════════════════════ */
export function Chapter09Workflow() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-09">
        <SectionTitle
          step="09"
          eyebrow="Cycle de vie d'un bulletin"
          title="Le workflow de validation en 4 étapes"
          description="Aucun bulletin ne passe directement au paiement. Chaque salaire suit un parcours contrôlé : RH, comptabilité, paiement effectif. Verrouillage automatique aux étapes finales."
          Icon={GitBranch}
          gradient="linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)"
        />

        {/* Visualisation du workflow */}
        <div className="panel p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <WorkflowStep
              num="1"
              label="brouillon"
              title="Brouillon"
              desc="Le bulletin vient d'être calculé. Modifiable, recalculable, supprimable."
              color="#FBBF24"
              isCurrent
            />
            <WorkflowStep
              num="2"
              label="valide_rh"
              title="Validé RH"
              desc="Le responsable RH valide le contenu. Plus modifiable directement, mais rejetable."
              color="#3B82F6"
              isCurrent
            />
            <WorkflowStep
              num="3"
              label="valide_compta"
              title="Validé Comptabilité"
              desc="Le service comptable contrôle et approuve. Verrouillage définitif."
              color="#10B981"
              isCurrent
              locked
            />
            <WorkflowStep
              num="4"
              label="paye"
              title="Payé"
              desc="Date de paiement enregistrée. État final."
              color="#059669"
              isCurrent
              locked
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Callout
            variant="warning"
            title="Rejet en cours de workflow"
            Icon={XCircle}
          >
            <p>
              Tant qu'un bulletin n'a pas été validé par la comptabilité, le RH
              peut le <strong>rejeter</strong>
              avec un commentaire. Il repasse alors en{' '}
              <Pill tone="accent">brouillon</Pill> et redevient modifiable. Une
              fois validé Compta, plus de retour en arrière sans intervention
              administrative.
            </p>
          </Callout>
          <Callout
            variant="security"
            title="Verrouillage automatique"
            Icon={Lock}
          >
            <p>
              Quand un bulletin atteint <Pill tone="success">valide_compta</Pill>{' '}
              ou <Pill tone="success">paye</Pill>, le système empêche toute
              modification de la période concernée : ajout d'élément manuel,
              recalcul, ou suppression sont bloqués. Cette règle protège
              l'intégrité comptable.
            </p>
          </Callout>
        </div>

        <Callout variant="tip" title="Bonne pratique de gouvernance">
          <p>
            Confiez le rôle <em>Validation RH</em> à une personne, et{' '}
            <em>Validation Comptabilité</em> à une autre. La séparation des
            pouvoirs garantit qu'aucun salaire ne sort sans double contrôle. Le
            système enregistre l'identifiant et l'horodatage de chaque validation,
            traçable jusqu'à la paie effective.
          </p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function WorkflowStep({
  num,
  label,
  title,
  desc,
  color,
  locked,
}: {
  num: string
  label: string
  title: string
  desc: string
  color: string
  isCurrent?: boolean
  locked?: boolean
}) {
  return (
    <div className="relative panel p-4 overflow-hidden">
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{
          background: color,
        }}
      />
      <div className="flex items-center gap-2 mb-2">
        <span
          className="h-7 w-7 rounded-md flex items-center justify-center font-mono text-[12px] font-bold text-white shadow-flat"
          style={{
            background: color,
          }}
        >
          {num}
        </span>
        {locked && <Lock className="h-3.5 w-3.5 text-ink-500" />}
      </div>
      <div
        className="font-mono text-[10px] font-bold uppercase tracking-wider"
        style={{
          color,
        }}
      >
        {label}
      </div>
      <div className="font-display text-base font-bold text-ink-900 leading-tight mt-0.5">
        {title}
      </div>
      <p className="text-[12px] text-ink-600 mt-1.5 leading-relaxed">{desc}</p>
    </div>
  )
}
/* ════════════════════════════════════════════════════════════════
   CHAPITRE 10 — ÉLÉMENTS MANUELS
   ════════════════════════════════════════════════════════════════ */
export function Chapter10Elements() {
  return (
    <div className="page-specific">
      <ChapterShell id="ch-10">
        <SectionTitle
          step="10"
          eyebrow="Ajustements mensuels"
          title="Les éléments manuels du mois"
          description="Les règles automatiques couvrent l'essentiel, mais chaque mois apporte son lot d'exceptions : avances, rappels, retenues exceptionnelles. C'est ici que vous les saisissez."
          Icon={FileText}
          gradient="linear-gradient(135deg, #FBBF24 0%, #D97706 100%)"
        />

        <div className="doc-prose">
          <p>
            Un élément manuel se rattache toujours à un <strong>employé</strong>{' '}
            et à une <strong>période</strong>. Il s'ajoute au bulletin lors du
            calcul (ou du recalcul). Cinq types sont reconnus :
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <ElementCard
            code="avance"
            color="#DC2626"
            title="Avance sur salaire"
            desc="Somme prêtée à l'employé avant la paie, déduite du net du mois."
            isDeduction
          />
          <ElementCard
            code="acompte"
            color="#DC2626"
            title="Acompte"
            desc="Versement partiel anticipé, retranché à la paie complète."
            isDeduction
          />
          <ElementCard
            code="rappel"
            color="#059669"
            title="Rappel de salaire"
            desc="Régularisation positive : oubli de prime, augmentation rétroactive."
            isDeduction={false}
          />
          <ElementCard
            code="retenue_exceptionnelle"
            color="#DC2626"
            title="Retenue exceptionnelle"
            desc="Pénalité, casse de matériel, remboursement d'un trop-perçu."
            isDeduction
          />
          <ElementCard
            code="autre"
            color="#6E6B5C"
            title="Autre"
            desc="Cas particuliers qui ne rentrent dans aucune catégorie standard."
          />
        </div>

        <Callout variant="warning" title="Période verrouillée = ajout impossible">
          <p>
            Vous ne pouvez ajouter ou supprimer un élément manuel{' '}
            <strong>que pour un bulletin en brouillon</strong>. Dès la validation
            comptable, la période est verrouillée. Pour rectifier, il faut
            désactiver la validation (action administrative) ou créer un élément
            correctif sur la période suivante.
          </p>
        </Callout>

        <Callout variant="tip" title="Imposable ou non ?">
          <p>
            Pour chaque élément, vous précisez s'il est <strong>imposable</strong>{' '}
            (entre dans le brut soumis à cotisations) et s'il s'agit d'une{' '}
            <strong>déduction</strong>. Un rappel de salaire imposable est un
            ajout au brut. Une avance est une retenue sur le net après
            cotisations.
          </p>
        </Callout>
      </ChapterShell>
    </div>
  )
}
function ElementCard({
  code,
  color,
  title,
  desc,
  isDeduction,
}: {
  code: string
  color: string
  title: string
  desc: string
  isDeduction?: boolean
}) {
  return (
    <div className="panel p-4 relative overflow-hidden">
      <div
        className="absolute inset-y-0 left-0 w-1"
        style={{
          background: color,
        }}
      />
      <div className="pl-2">
        <div className="flex items-center justify-between mb-1.5">
          <code
            className="font-mono text-[10px] font-bold uppercase"
            style={{
              color,
            }}
          >
            {code}
          </code>
          {isDeduction !== undefined &&
            (isDeduction ? (
              <span className="tag-danger">Retenue</span>
            ) : (
              <span className="tag-success">Ajout</span>
            ))}
        </div>
        <div className="font-display text-base font-bold text-ink-900 leading-tight">
          {title}
        </div>
        <p className="text-[12.5px] text-ink-600 mt-1.5 leading-relaxed">
          {desc}
        </p>
      </div>
    </div>
  )
}
