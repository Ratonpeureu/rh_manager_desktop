import React from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import type {
  DecisionRh,
  SessionEntretien,
  SyntheseEntretienIA } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { formatDateTime } from "./recrutementDisplay";

const DECISIONS: Array<{value: DecisionRh;label: string;activeClass: string;}> = [
{ value: "recrute", label: "Recruter", activeClass: "border-emerald-400 bg-emerald-50 text-emerald-800" },
{ value: "a_revoir", label: "À revoir", activeClass: "border-amber-400 bg-amber-50 text-amber-800" },
{ value: "en_attente", label: "En attente", activeClass: "border-accent-400 bg-accent-50 text-accent-800" },
{ value: "refuse", label: "Refuser", activeClass: "border-rose-400 bg-rose-50 text-rose-800" }];


export function InterviewDecision({
  session,
  synthesis,
  decision,
  onDecisionChange,
  notes,
  onNotesChange,
  saving,
  onSave,
  onNextSession










}: {session: SessionEntretien;synthesis: SyntheseEntretienIA | null;decision: DecisionRh | "";onDecisionChange: (value: DecisionRh) => void;notes: string;onNotesChange: (value: string) => void;saving: boolean;onSave: () => void;onNextSession?: () => void;}) {
  const isClosed = session.statut === "clos";
  const recorded = DECISIONS.find((item) => item.value === session.decision_rh);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section>
        {isClosed && recorded ?
        <div className={`rounded-lg border p-5 ${recorded.activeClass}`}>
            <p className="label-micro !text-current">Décision enregistrée</p>
            <p className="mt-1 font-display text-3xl">{recorded.label}</p>
            {session.decision_at &&
          <p className="mt-1 text-xs opacity-80">le {formatDateTime(session.decision_at)}</p>
          }
            {session.decision_rh_notes &&
          <p className="mt-4 whitespace-pre-wrap border-t border-ink-900/10 pt-3 text-sm leading-relaxed text-ink-700">
                {session.decision_rh_notes}
              </p>
          }
          </div> :

        <>
            <h4 className="text-lg font-semibold text-ink-900">Décision finale</h4>
            <p className="mt-1 text-sm text-ink-600">
              La recommandation IA est une aide. La décision finale appartient toujours au RH.
            </p>
            <div
            className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4"
            role="radiogroup"
            aria-label="Décision RH">
            
              {DECISIONS.map((option) => {
              const active = decision === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={isClosed}
                  onClick={() => onDecisionChange(option.value)}
                  className={`h-12 rounded-md border px-2 text-sm font-semibold transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50 ${
                  active ?
                  option.activeClass :
                  "border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50"}`
                  }>
                  
                    {option.label}
                  </button>);

            })}
            </div>
            <Textarea
            value={notes}
            disabled={isClosed}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder="Motif ou commentaire de décision (optionnel)"
            className="mt-4 min-h-[100px]" />
          
            <div className="mt-4 flex justify-end">
              <Button variant="accent" loading={saving} disabled={!decision} onClick={onSave}>
                {!saving && <Check className="h-4 w-4" strokeWidth={3} />}
                Enregistrer la décision
              </Button>
            </div>
          </>
        }

        {isClosed && onNextSession &&
        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-ink-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-ink-600">Dossier clos. Candidat suivant dans la file.</p>
            <Button variant="primary" size="sm" onClick={onNextSession}>
              Entretien suivant
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      </section>

      <aside className="h-fit rounded-lg border border-ink-200 bg-ink-50 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <Sparkles className="h-4 w-4 text-accent-700" />
          Rappel de la recommandation IA
        </p>
        {synthesis ?
        <>
            <p className="mt-2 text-sm font-semibold capitalize text-ink-900">
              {synthesis.recommandation?.replaceAll("_", " ")}
            </p>
            <p className="mt-1 line-clamp-6 text-xs leading-relaxed text-ink-600">
              {synthesis.justification}
            </p>
          </> :

        <p className="mt-2 text-xs leading-relaxed text-ink-500">
            Aucune synthèse IA disponible pour cette session.
          </p>
        }
      </aside>
    </div>);

}