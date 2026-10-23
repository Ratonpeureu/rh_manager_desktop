import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import type { SyntheseEntretienIA } from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { formatDateTime } from "./recrutementDisplay";

export function InterviewSynthesis({
  synthesis,
  pending,
  canFinish,
  finishing,
  synthesisRunning,
  onFinish,
  onGoDecision,
  onNextSession









}: {synthesis: SyntheseEntretienIA | null;pending: boolean;canFinish: boolean;finishing: boolean;synthesisRunning: boolean;onFinish: () => void;onGoDecision: () => void;onNextSession?: () => void;}) {
  if (synthesis) {
    return (
      <div className="space-y-5">
        <section className="rounded-lg border border-accent-300 bg-accent-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="label-micro text-accent-800">Recommandation IA</p>
            {synthesis.generated_at &&
            <span className="text-xs text-ink-500">
                Générée le {formatDateTime(synthesis.generated_at)}
              </span>
            }
          </div>
          <p className="mt-2 font-display text-2xl capitalize text-ink-900">
            {synthesis.recommandation?.replaceAll("_", " ")}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">{synthesis.justification}</p>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <SynthesisList title="Points forts" items={synthesis.points_forts} tone="success" />
          <SynthesisList title="Points de vigilance" items={synthesis.points_vigilance} tone="warning" />
        </div>

        {synthesis.coherence_cv_entretien &&
        <section className="rounded-lg border border-ink-200 bg-white p-4">
            <p className="label-micro">Cohérence CV / entretien</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              {synthesis.coherence_cv_entretien}
            </p>
          </section>
        }

        {(!!synthesis.questions_complementaires_suggerees?.length ||
        !!synthesis.suggestions_onboarding?.length) &&
        <div className="grid gap-4 md:grid-cols-2">
            <SynthesisList
            title="Questions complémentaires suggérées"
            items={synthesis.questions_complementaires_suggerees}
            tone="neutral" />
          
            <SynthesisList
            title="Suggestions d’onboarding"
            items={synthesis.suggestions_onboarding}
            tone="neutral" />
          
          </div>
        }

        <div className="flex flex-col gap-3 rounded-lg border border-ink-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 text-sm text-ink-600">
            La recommandation IA est une aide. La décision finale appartient au RH.
          </p>
          <Button variant="accent" onClick={onGoDecision}>
            Prendre la décision
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>);

  }

  if (pending) {
    return (
      <div className="space-y-4">
        <section className="flex flex-col items-center rounded-lg border border-accent-200 bg-accent-50 px-6 py-12 text-center">
          <motion.span
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-accent-700 shadow-flat">
            
            <Loader2 className="h-5 w-5 animate-spin" />
          </motion.span>
          <h4 className="mt-4 text-lg font-semibold text-ink-900">
            Synthèse IA en cours de génération
          </h4>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-600">
            Analyse le CV, le scoring, la grille et vos notes. La
            synthèse s’affichera ici automatiquement.
          </p>
        </section>
        {onNextSession &&
        <div className="flex flex-col gap-3 rounded-lg border border-ink-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-ink-600">
              Inutile d’attendre : un autre candidat est dans la file.
            </p>
            <Button variant="primary" size="sm" onClick={onNextSession}>
              Entretien suivant
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      </div>);

  }

  return (
    <section className="flex flex-col items-center rounded-lg border border-dashed border-ink-300 bg-white px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink-100 text-ink-600">
        <Sparkles className="h-5 w-5" />
      </span>
      <h4 className="mt-4 text-lg font-semibold text-ink-900">Pas encore de synthèse</h4>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-600">
        Terminez l’entretien pour générer une synthèse qui croise le CV, le
        scoring, la grille et vos notes.
      </p>
      {canFinish &&
      <Button
        variant="accent"
        className="mt-5"
        loading={finishing || synthesisRunning}
        disabled={synthesisRunning}
        onClick={onFinish}>
        
          {!finishing && !synthesisRunning && <Sparkles className="h-4 w-4" />}
          Terminer et générer la synthèse
        </Button>
      }
    </section>);

}

function SynthesisList({
  title,
  items,
  tone




}: {title: string;items?: string[];tone: "success" | "warning" | "neutral";}) {
  const colors = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    neutral: "border-ink-200 bg-white text-ink-800"
  }[tone];

  return (
    <section className={`rounded-lg border p-4 ${colors}`}>
      <p className="text-sm font-semibold">{title}</p>
      {items?.length ?
      <ul className="mt-3 space-y-2 text-sm leading-relaxed">
          {items.map((item, index) =>
        <li key={`${item}-${index}`} className="flex gap-2">
              <span aria-hidden="true">•</span>
              <span>{item}</span>
            </li>
        )}
        </ul> :

      <p className="mt-3 text-xs opacity-70">Aucun élément renseigné.</p>
      }
    </section>);

}