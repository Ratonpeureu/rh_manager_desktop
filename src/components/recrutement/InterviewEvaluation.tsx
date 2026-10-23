import React from "react";
import { ArrowRight, ClipboardList, MessageSquare, Sparkles } from "lucide-react";
import type {
  DossierEntretien,
  ReponseCritereEntretien } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { InterviewCriterion } from "./InterviewCriterion";
import { formatDateTime } from "./recrutementDisplay";

export function InterviewEvaluation({
  dossier,
  isClosed,
  savingCritereId,
  onAnswer,
  noteText,
  onNoteTextChange,
  savingNote,
  onAddNote,
  canFinish,
  finishing,
  synthesisRunning,
  onFinish,
  onGoSynthesis














}: {dossier: DossierEntretien;isClosed: boolean;savingCritereId: string | null;onAnswer: (critereId: string, answer: ReponseCritereEntretien) => void;noteText: string;onNoteTextChange: (value: string) => void;savingNote: boolean;onAddNote: () => void;canFinish: boolean;finishing: boolean;synthesisRunning: boolean;onFinish: () => void;onGoSynthesis: () => void;}) {
  const grille = dossier.grille;
  const answers = dossier.session.reponses_grille ?? {};
  const criteres = grille?.criteres ?? [];
  const answeredCount = criteres.filter((critere) => {
    const value = answers[critere.id]?.valeur;
    return value !== undefined && value !== null && value !== "";
  }).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="evaluation-title">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h4 id="evaluation-title" className="flex items-center gap-2 text-lg font-semibold text-ink-900">
                <ClipboardList className="h-4 w-4 text-accent-700" />
                Grille d’évaluation
              </h4>
              <p className="mt-1 text-sm text-ink-500">
                {grille?.nom || "Aucune grille liée à cette session"}
              </p>
            </div>
            {criteres.length > 0 &&
            <span className="font-mono text-xs font-semibold text-ink-600">
                {answeredCount}/{criteres.length} renseigné{answeredCount > 1 ? "s" : ""}
              </span>
            }
          </div>
          <div className="mt-4 rounded-lg border border-ink-200 bg-white p-5">
            {criteres.length ?
            criteres.map((critere) =>
            <InterviewCriterion
              key={critere.id}
              critere={critere}
              answer={answers[critere.id]}
              saving={savingCritereId === critere.id}
              disabled={isClosed}
              onChange={(answer) => onAnswer(critere.id, answer)} />

            ) :

            <p className="text-sm leading-relaxed text-ink-500">
                Aucune grille n’est liée à cette session. Vous pouvez tout de
                même prendre des notes et poursuivre jusqu’à la décision.
              </p>
            }
          </div>
          {criteres.length > 0 &&
          <p className="mt-2 text-xs text-ink-500">
              Chaque réponse est enregistrée automatiquement.
            </p>
          }
        </section>

        <section aria-labelledby="notes-title">
          <h4 id="notes-title" className="flex items-center gap-2 text-lg font-semibold text-ink-900">
            <MessageSquare className="h-4 w-4 text-accent-700" />
            Notes du recruteur
          </h4>
          <p className="mt-1 text-sm text-ink-500">Observations pendant l’entretien</p>

          {!isClosed &&
          <div className="mt-4">
              <Textarea
              value={noteText}
              onChange={(event) => onNoteTextChange(event.target.value)}
              placeholder="Point fort, réserve, information à vérifier…"
              className="min-h-[100px]" />
            
              <div className="mt-2 flex justify-end">
                <Button
                variant="outline"
                size="sm"
                loading={savingNote}
                disabled={!noteText.trim()}
                onClick={onAddNote}>
                
                  {!savingNote && <MessageSquare className="h-3.5 w-3.5" />}
                  Ajouter la note
                </Button>
              </div>
            </div>
          }

          {dossier.notes.length > 0 ?
          <ol className="mt-4 space-y-2">
              {dossier.notes.map((note) =>
            <li key={note.id} className="rounded-md border border-ink-200 bg-ink-50 p-3">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
                    {note.contenu}
                  </p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-ink-400">
                    {note.auteur || "RH"} · {formatDateTime(note.created_at)}
                  </p>
                </li>
            )}
            </ol> :

          <p className="mt-4 text-xs text-ink-400">Aucune note pour le moment.</p>
          }
        </section>
      </div>

      {!isClosed &&
      <div className="flex flex-col gap-4 rounded-lg border border-ink-900 bg-ink-900 px-5 py-4 text-white sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Entretien terminé ?</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-300">
              La synthèse IA croise le CV, le scoring, la grille et vos notes.
            </p>
          </div>
          {canFinish ?
        <Button
          variant="accent"
          loading={finishing || synthesisRunning}
          disabled={synthesisRunning}
          onClick={onFinish}>
          
              {!finishing && !synthesisRunning && <Sparkles className="h-4 w-4" />}
              {synthesisRunning ? "Analyse IA en cours…" : "Terminer et générer la synthèse"}
            </Button> :

        <Button variant="accent" onClick={onGoSynthesis}>
              Voir la synthèse
              <ArrowRight className="h-4 w-4" />
            </Button>
        }
        </div>
      }
    </div>);

}