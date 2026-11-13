import React from "react";
import { Check, FileText } from "lucide-react";
import {
  INTERVIEW_STEPS,
  getStepFromStatut,
  getStepIndex,
  type InterviewStep } from
"./interviewSteps";
import { tt } from '@/i18n/translate';

export type InterviewView = InterviewStep | "dossier";

export function InterviewStepper({
  statut,
  activeView,
  onSelect




}: {statut: string;activeView: InterviewView;onSelect: (view: InterviewView) => void;}) {
  const currentIndex = getStepIndex(getStepFromStatut(statut));
  const closed = statut === "clos";

  return (
    <nav aria-label={tt("Étapes de l’entretien")} className="flex flex-col gap-2 lg:flex-row">
      <ol className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-4">
        {INTERVIEW_STEPS.map((step, index) => {
          const done = closed || index < currentIndex;
          const current = !closed && index === currentIndex;
          const viewing = activeView === step.value;
          return (
            <li key={step.value}>
              <button
                type="button"
                onClick={() => onSelect(step.value)}
                aria-current={viewing ? "step" : undefined}
                className={`flex h-full w-full items-center gap-3 rounded-md border px-3 py-2.5 text-start transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
                viewing ?
                "border-accent-400 bg-accent-50" :
                "border-ink-200 bg-white hover:bg-ink-50"}`
                }>
                
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                  done ?
                  "bg-emerald-600 text-white" :
                  current ?
                  "bg-accent-400 text-ink-900" :
                  "bg-ink-100 text-ink-500"}`
                  }>
                  
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink-900">
                    {step.label}
                  </span>
                  <span
                    className={`block truncate text-[11px] ${
                    current ? "font-semibold text-accent-800" : "text-ink-500"}`
                    }>
                    
                    {current ? tt("Étape en cours") : step.hint}
                  </span>
                </span>
              </button>
            </li>);

        })}
      </ol>
      <button
        type="button"
        onClick={() => onSelect("dossier")}
        aria-current={activeView === "dossier" ? "page" : undefined}
        className={`inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
        activeView === "dossier" ?
        "border-accent-400 bg-accent-50 text-ink-900" :
        "border-ink-200 bg-white text-ink-700 hover:bg-ink-50"}`
        }>
        
        <FileText className="h-4 w-4 text-accent-700" />{tt("Dossier candidat")}</button>
    </nav>);

}