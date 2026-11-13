import React from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  FileText,
  Sparkles,
} from 'lucide-react'
import type { CandidatResume } from '@/lib/scoring_rank_api'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
const PROFILE_IMAGES = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=85',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=85',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=85',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=85',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&q=85',
]
function getAvatar(name: string) {
  const hash = name
    .split('')
    .reduce((total, char) => total + char.charCodeAt(0), 0)
  return PROFILE_IMAGES[hash % PROFILE_IMAGES.length]
}
function getScoreMeta(score: number) {
  if (score >= 80) {
    return {
      label: tt("Excellent match"),
      text: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
    }
  }
  if (score >= 60) {
    return {
      label: tt("Profil solide"),
      text: 'text-accent-800',
      bg: 'bg-accent-50',
      border: 'border-accent-200',
      dot: 'bg-accent-500',
    }
  }
  if (score >= 45) {
    return {
      label: tt("À examiner"),
      text: 'text-amber-800',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
    }
  }
  return {
    label: tt("Match faible"),
    text: 'text-rose-800',
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
  }
}
function getDimensionTone(score: number) {
  if (score >= 75) return 'bg-emerald-500'
  if (score >= 55) return 'bg-accent-500'
  if (score >= 40) return 'bg-amber-500'
  return 'bg-rose-500'
}
function formatDimension(dimension: string) {
  return dimension
    .replaceAll('_', ' ')
    .replace(/^\w/, (letter) => letter.toUpperCase())
}
function formatDate(date: string) {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return 'Date inconnue'
  return parsed.toLocaleDateString(appLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
function ScoreRing({
  score,
  tone,
}: {
  score: number
  tone: ReturnType<typeof getScoreMeta>
}) {
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)))
  return (
    <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center">
      <span
        className={`absolute font-mono text-lg font-extrabold ${tone.text}`}
      >
        {normalizedScore}
      </span>
    </div>
  )
}
export function CandidateCard({
  candidat,
  onOpen,
  onScore,
  scoring,
}: {
  candidat: CandidatResume
  onOpen: () => void
  onScore: () => void
  scoring: boolean
}) {
  const score = Math.round(candidat.score_global ?? 0)
  const scoreMeta = getScoreMeta(score)
  const dimensions = Object.entries(candidat.score_par_dimension ?? {}).slice(
    0,
    4,
  )
  const avatar = getAvatar(candidat.name)
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-flat">
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <img
              src={avatar}
              alt={tt("Portrait de {{name}}", { name: candidat.name })}
              className="h-14 w-14 rounded-xl border-2 border-white object-cover shadow-raise"
            />
            <span
              className={`absolute -bottom-1 -end-1 h-4 w-4 rounded-full border-2 border-white ${scoreMeta.dot}`}
              aria-label={scoreMeta.label}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-display text-xl leading-tight text-ink-900">
                  {candidat.name}
                </h3>
                <p className="mt-1 truncate text-sm text-ink-500">
                  {candidat.category || tt("Candidature spontanée")}
                </p>
              </div>

              <ScoreRing score={score} tone={scoreMeta} />
            </div>

            <div
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${scoreMeta.bg} ${scoreMeta.border} ${scoreMeta.text}`}
            >
              <Sparkles size={12} />
              {scoreMeta.label}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-ink-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-700">
            <CheckCircle2 size={12} />
            {candidat.verdict || tt("À analyser")}
          </span>

          <span className="inline-flex items-center rounded-md border border-ink-200 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-600">
            {candidat.decision || tt("En attente")}
          </span>

          {candidat.has_cv ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-accent-800">
              <FileText size={12} />{tt("CV reçu")}</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-800">
              <CircleAlert size={12} />{tt("Sans CV")}</span>
          )}
        </div>

        {dimensions.length > 0 && (
          <div className="mt-5 rounded-xl border border-ink-200 bg-ink-50 p-3">
            <div className="mb-3 flex items-center justify-between">
              <span className="label-micro">{tt("Compatibilité du profil")}</span>
              <span className="text-[10px] font-semibold text-ink-500">{tt("Par dimension")}</span>
            </div>

            <div className="space-y-2.5">
              {dimensions.map(([dimension, dimensionScore]) => {
                const normalizedScore = Math.max(
                  0,
                  Math.min(100, Number(dimensionScore) || 0),
                )
                return (
                  <div key={dimension}>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="truncate text-[11px] font-medium text-ink-600">
                        {formatDimension(dimension)}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-ink-900">
                        {Math.round(normalizedScore)}
                      </span>
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-ink-200">
                      <div
                        className={`h-full rounded-full ${getDimensionTone(normalizedScore)}`}
                        style={{
                          width: `${normalizedScore}%`,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-500">
          <CalendarDays size={14} className="text-ink-400" />{tt("Candidature reçue le {{formatDate}}", { formatDate: formatDate(candidat.date_postulation) })}</div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-ink-200 bg-ink-50/70 p-3">
        <button
          type="button"
          onClick={onScore}
          disabled={scoring}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-ink-300 bg-white px-3 text-xs font-bold text-ink-800 transition-colors hover:border-accent-400 hover:text-accent-800 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
        >
          {scoring ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink-300 border-t-accent-600" />{tt("Scoring…")}</>
          ) : (
            <>
              <Sparkles size={15} />{tt("Scorer")}</>
          )}
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-ink-900 px-3 text-xs font-bold text-white transition-colors hover:bg-accent-700 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:ring-offset-2"
          aria-label={tt("Ouvrir le dossier de {{name}}", { name: candidat.name })}
        >{tt("Dossier")}<ChevronRight size={16} strokeWidth={2.5} />
        </button>
      </div>

      <ArrowUpRight
        size={16}
        className="pointer-events-none absolute end-4 top-4 text-accent-500 opacity-0 transition-opacity group-hover:opacity-100"
      />
    </article>
  )
}
