import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  ajouterNoteEntretien,
  enregistrerDecisionEntretien,
  enregistrerReponsesEntretien,
  getDossierEntretien,
  getRecrutementTaskResult,
  terminerEntretien,
  type DecisionRh,
  type DossierEntretien,
  type ReponseCritereEntretien } from
"@/lib/scoring_rank_api";
import type { PlanifierEntretienResult } from "@/lib/api_routes/config_auto_recrut";
import { isSynthesisPendingStatut } from "./interviewSteps";
import { errorMessage } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

export function useInterviewWorkspace(
sessionId: string,
onQueueChanged: () => void | Promise<void>)
{
  const [dossier, setDossier] = useState<DossierEntretien | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingCritereId, setSavingCritereId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [synthesisTaskId, setSynthesisTaskId] = useState<string | null>(null);
  const [nextSessionId, setNextSessionId] = useState<string | null>(null);
  const [planification, setPlanification] =
  useState<PlanifierEntretienResult | null>(null);
  const [decision, setDecision] = useState<DecisionRh | "">("");
  const [decisionNotes, setDecisionNotes] = useState("");
  const [savingDecision, setSavingDecision] = useState(false);

  const loadDossier = useCallback(
    async (silent = false): Promise<DossierEntretien | null> => {
      if (!silent) setLoading(true);
      try {
        const data = await getDossierEntretien(sessionId);
        setDossier(data);
        if (!silent) {
          setDecision(data.session.decision_rh ?? "");
          setDecisionNotes(data.session.decision_rh_notes ?? "");
        }
        return data;
      } catch (error) {
        if (!silent) toast.error(errorMessage(error, "Dossier indisponible."));
        return null;
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [sessionId]
  );

  useEffect(() => {
    void loadDossier();
  }, [loadDossier]);

  // Suivi de la tâche de synthèse lancée par « Terminer l'entretien ».
  useEffect(() => {
    if (!synthesisTaskId) return;

    const checkTask = async () => {
      try {
        const task = await getRecrutementTaskResult(synthesisTaskId);
        const state = String(task.status || "").toUpperCase();
        if (state === "SUCCESS" || state === "SUCCÈS" || state === "TERMINE") {
          setSynthesisTaskId(null);
          await loadDossier(true);
          await onQueueChanged();
          toast.success(tt("La synthèse IA est prête."));
        }
        if (state === "FAILURE" || state === "ERROR" || state === "ECHEC") {
          setSynthesisTaskId(null);
          toast.error(task.error || tt("La génération de la synthèse a échoué."));
          await loadDossier(true);
        }
      } catch {

        // Le prochain cycle de polling réessaiera.
      }};

    void checkTask();
    const interval = window.setInterval(() => void checkTask(), 2500);
    return () => window.clearInterval(interval);
  }, [loadDossier, onQueueChanged, synthesisTaskId]);

  // Si le backend indique une synthèse en cours sans tâche suivie localement
  // (ex. dossier rouvert), on relit le dossier jusqu'au changement de statut.
  const statut = dossier?.session.statut;
  useEffect(() => {
    if (synthesisTaskId || !isSynthesisPendingStatut(statut)) return;
    const interval = window.setInterval(() => {
      void loadDossier(true).then((data) => {
        if (data && data.session.statut !== statut) void onQueueChanged();
      });
    }, 5000);
    return () => window.clearInterval(interval);
  }, [loadDossier, onQueueChanged, statut, synthesisTaskId]);

  const saveAnswer = async (critereId: string, answer: ReponseCritereEntretien) => {
    if (!dossier) return;
    const previous = dossier;

    setDossier({
      ...dossier,
      session: {
        ...dossier.session,
        statut: dossier.session.statut === "a_faire" ? "en_cours" : dossier.session.statut,
        reponses_grille: {
          ...dossier.session.reponses_grille,
          [critereId]: {
            ...dossier.session.reponses_grille[critereId],
            ...answer
          }
        }
      }
    });
    setSavingCritereId(critereId);

    try {
      await enregistrerReponsesEntretien(sessionId, {
        [critereId]: {
          ...previous.session.reponses_grille[critereId],
          ...answer
        }
      });
      if (previous.session.statut === "a_faire") void onQueueChanged();
    } catch (error) {
      setDossier(previous);
      toast.error(errorMessage(error, "Impossible d’enregistrer la réponse."));
    } finally {
      setSavingCritereId(null);
    }
  };

  const addNote = async () => {
    const contenu = noteText.trim();
    if (!contenu) return;
    setSavingNote(true);
    try {
      await ajouterNoteEntretien(sessionId, contenu);
      setNoteText("");
      await loadDossier(true);
      toast.success(tt("Note ajoutée au dossier."));
    } catch (error) {
      toast.error(errorMessage(error, "Impossible d’ajouter la note."));
    } finally {
      setSavingNote(false);
    }
  };

  const finishInterview = async (): Promise<boolean> => {
    if (!window.confirm(tt("Terminer cet entretien et lancer la synthèse IA du dossier ?"))) {
      return false;
    }
    setFinishing(true);
    try {
      const response = await terminerEntretien(sessionId);
      setSynthesisTaskId(response.synthese_task_id);
      setNextSessionId(response.session_suivante_id ?? null);
      await loadDossier(true);
      await onQueueChanged();
      toast.success(tt("Entretien terminé. La synthèse IA est en cours."));
      return true;
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de terminer l’entretien."));
      return false;
    } finally {
      setFinishing(false);
    }
  };

  const saveDecision = async () => {
    if (!decision) {
      toast.error(tt("Sélectionnez une décision RH."));
      return;
    }
    setSavingDecision(true);
    try {
      await enregistrerDecisionEntretien(sessionId, {
        decision_rh: decision,
        decision_rh_notes: decisionNotes
      });
      toast.success(tt("Décision RH enregistrée."));
      await loadDossier();
      await onQueueChanged();
    } catch (error) {
      toast.error(errorMessage(error, "Impossible d’enregistrer la décision."));
    } finally {
      setSavingDecision(false);
    }
  };

  const handlePlanned = (result: PlanifierEntretienResult) => {
    setPlanification(result);
    void loadDossier(true);
    void onQueueChanged();
  };

  return {
    dossier,
    loading,
    loadDossier,
    savingCritereId,
    saveAnswer,
    noteText,
    setNoteText,
    savingNote,
    addNote,
    finishing,
    finishInterview,
    synthesisTaskId,
    nextSessionId,
    planification,
    handlePlanned,
    decision,
    setDecision,
    decisionNotes,
    setDecisionNotes,
    savingDecision,
    saveDecision
  };
}