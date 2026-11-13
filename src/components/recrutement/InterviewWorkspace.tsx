import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ClipboardList, Loader2, RefreshCw, Sparkles } from "lucide-react";
import type { SessionEntretien } from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Panel";
import { InterviewCandidateFile } from "./InterviewCandidateFile";
import { InterviewDecision } from "./InterviewDecision";
import { InterviewEvaluation } from "./InterviewEvaluation";
import { InterviewStepper, type InterviewView } from "./InterviewStepper";
import { InterviewSynthesis } from "./InterviewSynthesis";
import { PlanifierEntretienCard } from "./PlanifierEntretienCard";
import {
  getSessionStatusMeta,
  getStepFromStatut,
  isSynthesisPendingStatut } from
"./interviewSteps";
import { formatDateTime, getInitials } from "./recrutementDisplay";
import { useInterviewWorkspace } from "./useInterviewWorkspace";
import { tt } from '@/i18n/translate';

export function InterviewWorkspace({
  session,
  candidateName,
  onQueueChanged,
  onSelectSession





}: {session: SessionEntretien;candidateName: string;onQueueChanged: () => void | Promise<void>;onSelectSession: (sessionId: string) => void;}) {
  const ws = useInterviewWorkspace(session.id, onQueueChanged);
  const [view, setView] = useState<InterviewView | null>(null);

  useEffect(() => {
    if (ws.dossier && view === null) {
      setView(getStepFromStatut(ws.dossier.session.statut));
    }
  }, [ws.dossier, view]);

  if (ws.loading && !ws.dossier) {
    return (
      <div className="panel flex min-h-[360px] items-center justify-center text-sm text-ink-500">
        <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-700" />{tt("Chargement du dossier d’entretien…")}</div>);

  }

  if (!ws.dossier) {
    return (
      <div className="panel">
        <EmptyState
          icon={ClipboardList}
          title={tt("Dossier indisponible")}
          description={tt("Aucun dossier de cet entretien.")}
          action={
          <Button variant="outline" size="sm" onClick={() => void ws.loadDossier()}>
              <RefreshCw className="h-3.5 w-3.5" />{tt("Réessayer")}</Button>
          } />
        
      </div>);

  }

  const dossier = ws.dossier;
  const current = dossier.session;
  const status = getSessionStatusMeta(current.statut);
  const isClosed = current.statut === "clos";
  const synthesis = current.synthese_ia ?? null;
  const synthesisRunning = Boolean(ws.synthesisTaskId);
  const synthesisPending = synthesisRunning || isSynthesisPendingStatut(current.statut);
  const canFinish = !isClosed && !synthesis;
  const activeView: InterviewView = view ?? getStepFromStatut(current.statut);
  const name = dossier.candidat?.name || candidateName;
  const scoreCv = dossier.rapport_scoring?.score_global;
  const goNextSession = ws.nextSessionId ?
  () => onSelectSession(ws.nextSessionId as string) :
  undefined;

  const handleFinish = async () => {
    const ok = await ws.finishInterview();
    if (ok) setView("synthese");
  };

  return (
    <article className="panel overflow-hidden">
      <header className="space-y-5 border-b border-ink-200 px-5 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink-900 font-mono text-sm font-bold text-white">
            {getInitials(name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="label-micro">{tt("Dossier d’entretien")}</p>
            <h3 className="truncate font-display text-2xl leading-tight text-ink-900 md:text-3xl">
              {name}
            </h3>
            <p className="mt-0.5 text-sm text-ink-500">
              {dossier.candidat?.category || tt("Candidature")}
              {current.date_debut ? tt("· commencé le {{formatDateTime}}", { formatDateTime: formatDateTime(current.date_debut) }) : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {scoreCv != null &&
            <span className="inline-flex items-center gap-2 rounded-md border border-ink-200 bg-ink-50 px-3 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-accent-700" />
                <span className="text-xs font-semibold text-ink-600">{tt("Score CV")}</span>
                <span className="font-mono text-lg font-semibold text-ink-900">
                  {Math.round(Number(scoreCv) || 0)}
                </span>
              </span>
            }
            <span className={status.className}>
              {synthesisRunning ? tt("Analyse IA en cours") : status.label}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => void ws.loadDossier()}
              aria-label={tt("Actualiser le dossier")}>
              
              <RefreshCw className={`h-3.5 w-3.5 ${ws.loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        <InterviewStepper statut={current.statut} activeView={activeView} onSelect={setView} />
      </header>

      <div className="p-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}>
            
            {activeView === "convocation" &&
            <PlanifierEntretienCard
              sessionId={current.id}
              disabled={isClosed}
              result={ws.planification}
              onPlanned={ws.handlePlanned}
              onNext={() => setView("evaluation")} />

            }
            {activeView === "evaluation" &&
            <InterviewEvaluation
              dossier={dossier}
              isClosed={isClosed}
              savingCritereId={ws.savingCritereId}
              onAnswer={(critereId, answer) => void ws.saveAnswer(critereId, answer)}
              noteText={ws.noteText}
              onNoteTextChange={ws.setNoteText}
              savingNote={ws.savingNote}
              onAddNote={() => void ws.addNote()}
              canFinish={canFinish}
              finishing={ws.finishing}
              synthesisRunning={synthesisRunning}
              onFinish={() => void handleFinish()}
              onGoSynthesis={() => setView("synthese")} />

            }
            {activeView === "synthese" &&
            <InterviewSynthesis
              synthesis={synthesis}
              pending={synthesisPending}
              canFinish={canFinish}
              finishing={ws.finishing}
              synthesisRunning={synthesisRunning}
              onFinish={() => void handleFinish()}
              onGoDecision={() => setView("decision")}
              onNextSession={goNextSession} />

            }
            {activeView === "decision" &&
            <InterviewDecision
              session={current}
              synthesis={synthesis}
              decision={ws.decision}
              onDecisionChange={ws.setDecision}
              notes={ws.decisionNotes}
              onNotesChange={ws.setDecisionNotes}
              saving={ws.savingDecision}
              onSave={() => void ws.saveDecision()}
              onNextSession={goNextSession} />

            }
            {activeView === "dossier" && <InterviewCandidateFile dossier={dossier} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </article>);

}