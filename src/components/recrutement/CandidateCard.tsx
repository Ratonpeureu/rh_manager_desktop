import React from "react";
import { CalendarDays, CircleAlert, FileText, Sparkles } from "lucide-react";
import type { CandidatResume } from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { formatDate, getInitials } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

function getScoreMeta(score: number) {
  if (score >= 80) {
    return { label: tt("Excellent match"), text: "text-emerald-700", bar: "bg-emerald-500" };
  }
  if (score >= 60) {
    return { label: tt("Profil solide"), text: "text-accent-800", bar: "bg-accent-500" };
  }
  if (score >= 45) {
    return { label: tt("À examiner"), text: "text-amber-800", bar: "bg-amber-500" };
  }
  return { label: tt("Match faible"), text: "text-rose-800", bar: "bg-rose-500" };
}

function getDimensionTone(score: number) {
  if (score >= 75) return "bg-emerald-500";
  if (score >= 55) return "bg-accent-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-rose-500";
}

function formatDimension(dimension: string) {
  return dimension.
  replaceAll("_", " ").
  replace(/^\w/, (letter) => letter.toUpperCase());
}

export function CandidateCard({
  candidat,
  active,
  onOpen,
  onScore,
  scoring






}: {candidat: CandidatResume;active: boolean;onOpen: () => void;onScore: () => void;scoring: boolean;}) {
  const score = Math.round(candidat.score_global ?? 0);
  const scoreMeta = getScoreMeta(score);
  const dimensions = Object.entries(candidat.score_par_dimension ?? {}).slice(0, 4);

  return (
    <article
      className={`overflow-hidden rounded-lg border bg-white transition-[border-color,box-shadow] duration-150 ease-out ${
      active ?
      "border-accent-400 shadow-flat ring-1 ring-accent-300" :
      "border-ink-200 hover:border-ink-300"}`
      }>
      
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={active}
        aria-label={tt("Ouvrir le dossier de {{name}}", { name: candidat.name })}
        className="flex w-full items-center gap-4 p-4 text-start focus-visible:outline-none focus-visible:shadow-focus">
        
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold ${
          active ? "bg-accent-400 text-ink-900" : "bg-ink-900 text-white"}`
          }
          aria-hidden="true">
          
          {getInitials(candidat.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink-900">
            {candidat.name}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-500">
            <CalendarDays className="h-3 w-3 shrink-0" />
            {formatDate(candidat.date_postulation, "Date inconnue")}
            {candidat.category ? ` · ${candidat.category}` : ""}
          </span>
          <span className="mt-2 flex flex-wrap gap-1.5">
            <span className="tag">{candidat.verdict || tt("À analyser")}</span>
            <span className="tag">{candidat.decision || tt("En attente")}</span>
            {candidat.has_cv ?
            <span className="tag-success">
                <FileText className="h-3 w-3" />{tt("CV reçu")}</span> :

            <span className="tag-danger">
                <CircleAlert className="h-3 w-3" />{tt("Sans CV")}</span>
            }
          </span>
        </span>
        <span className="shrink-0 text-end">
          <span className={`block font-mono text-2xl font-bold leading-none ${scoreMeta.text}`}>
            {score}
          </span>
          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-wide text-ink-500">
            {scoreMeta.label}
          </span>
        </span>
      </button>

      <div className="flex flex-col gap-3 border-t border-ink-150 bg-ink-50/50 px-4 py-3 sm:flex-row sm:items-center">
        {dimensions.length > 0 ?
        <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1.5">
            {dimensions.map(([dimension, dimensionScore]) => {
            const value = Math.max(0, Math.min(100, Number(dimensionScore) || 0));
            return (
              <div key={dimension} className="min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-ink-600">
                      {formatDimension(dimension)}
                    </span>
                    <span className="font-mono font-semibold text-ink-900">
                      {Math.round(value)}
                    </span>
                  </div>
                  <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-ink-200">
                    <div
                    className={`h-full rounded-full ${getDimensionTone(value)}`}
                    style={{ width: `${value}%` }} />
                  
                  </div>
                </div>);

          })}
          </div> :

        <p className="flex-1 text-xs text-ink-500">{tt("Aucun détail par dimension pour le moment.")}</p>
        }
        <Button
          variant="outline"
          size="sm"
          loading={scoring}
          onClick={onScore}
          className="shrink-0">
          
          {!scoring && <Sparkles className="h-3.5 w-3.5" />}{tt("Scorer")}</Button>
      </div>
    </article>);

}