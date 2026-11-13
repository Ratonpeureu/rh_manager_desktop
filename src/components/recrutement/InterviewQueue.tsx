import React from "react";
import type { SessionEntretien } from "@/lib/scoring_rank_api";
import {
  INTERVIEW_STEPS,
  getSessionStatusMeta,
  getStepFromStatut,
  getStepIndex } from
"./interviewSteps";
import { tt } from '@/i18n/translate';

export function InterviewQueue({
  sessions,
  selectedId,
  candidatNames,
  onSelect





}: {sessions: SessionEntretien[];selectedId: string | null;candidatNames: Map<string, string>;onSelect: (sessionId: string) => void;}) {
  return (
    <aside className="panel overflow-hidden xl:sticky xl:top-0">
      <div className="border-b border-ink-200 px-4 py-3">
        <p className="label-micro">{tt("File d’entretiens")}</p>
        <p className="mt-1 text-xs text-ink-500">{tt("Dans l’ordre défini à la création de la file.")}</p>
      </div>
      <ol className="max-h-[70vh] space-y-1 overflow-y-auto p-2">
        {sessions.map((session, index) => {
          const status = getSessionStatusMeta(session.statut);
          const stepIndex = getStepIndex(getStepFromStatut(session.statut));
          const closed = session.statut === "clos";
          const active = session.id === selectedId;
          const name = candidatNames.get(session.candidat_id) ?? session.candidat_id;

          return (
            <li key={session.id}>
              <button
                type="button"
                onClick={() => onSelect(session.id)}
                aria-current={active ? "true" : undefined}
                className={`flex w-full items-start gap-3 rounded-md border p-3 text-start transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
                active ?
                "border-accent-400 bg-accent-50" :
                "border-transparent hover:bg-ink-50"}`
                }>
                
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                  active ? "bg-accent-400 text-ink-900" : "bg-ink-900 text-white"}`
                  }>
                  
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-900">
                    {name}
                  </span>
                  <span className={`mt-1.5 inline-flex ${status.className}`}>
                    {status.label}
                  </span>
                  <span className="mt-2.5 flex gap-1" aria-hidden="true">
                    {INTERVIEW_STEPS.map((step, stepPosition) =>
                    <span
                      key={step.value}
                      className={`h-1 flex-1 rounded-full ${
                      closed || stepPosition < stepIndex ?
                      "bg-emerald-500" :
                      stepPosition === stepIndex ?
                      "bg-accent-400" :
                      "bg-ink-200"}`
                      } />

                    )}
                  </span>
                </span>
              </button>
            </li>);

        })}
      </ol>
    </aside>);

}