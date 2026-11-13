import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  Check,
  ChevronRight,
  ClipboardList,
  FileText,
  Loader2,
  MessageSquare,
  Play,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  ajouterNoteEntretien,
  demarrerEntretiens,
  enregistrerDecisionEntretien,
  enregistrerReponsesEntretien,
  getDossierEntretien,
  getFileEntretiens,
  getRecrutementTaskResult,
  listGrillesEntretien,
  terminerEntretien,
  type CandidatResume,
  type CritereEntretien,
  type DecisionRh,
  type DossierEntretien,
  type GrilleEntretien,
  type ReponseCritereEntretien,
  type SessionEntretien,
} from "@/lib/scoring_rank_api";
import { planifierEntretien } from "@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type EntretienFlowPanelProps = {
  campagneId: string;
  candidats: CandidatResume[];
};

type StatusMeta = {
  label: string;
  className: string;
};

function getStatusMeta(statut: string): StatusMeta {
  const statuses: Record<string, StatusMeta> = {
    a_faire: {
      label: tt("À mener"),
      className: "tag",
    },
    en_cours: {
      label: tt("En cours"),
      className: "tag border-amber-200 bg-amber-50 text-amber-800",
    },
    termine: {
      label: tt("Synthèse en cours"),
      className: "tag-accent",
    },
    analyse_en_cours: {
      label: tt("Analyse IA"),
      className: "tag-accent",
    },
    analyse_prete: {
      label: tt("Synthèse prête"),
      className: "tag-success",
    },
    clos: {
      label: tt("Décision enregistrée"),
      className: "tag",
    },
  };

  return (
    statuses[statut] ?? {
      label: statut || tt("Inconnu"),
      className: "tag",
    }
  );
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString(appLocale(), {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EntretienFlowPanel({
  campagneId,
  candidats,
}: EntretienFlowPanelProps) {
  const [sessions, setSessions] = useState<SessionEntretien[]>([]);
  const [grilles, setGrilles] = useState<GrilleEntretien[]>([]);
  const [loading, setLoading] = useState(true);
  const [startOpen, setStartOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );

  const candidatNames = useMemo(
    () =>
      new Map(
        candidats.map((candidat) => [
          candidat.candidat_id,
          candidat.name || "Candidat sans nom",
        ]),
      ),
    [candidats],
  );

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const [queue, availableGrilles] = await Promise.all([
        getFileEntretiens(campagneId),
        listGrillesEntretien(campagneId),
      ]);

      setSessions(queue);
      setGrilles(availableGrilles);

      setSelectedSessionId((current) => {
        if (current && queue.some((session) => session.id === current)) {
          return current;
        }

        return queue[0]?.id ?? null;
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de charger la file d’entretiens."),
      );
    } finally {
      setLoading(false);
    }
  }, [campagneId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedSession =
    sessions.find((session) => session.id === selectedSessionId) ?? null;

  return (
    <section className="space-y-5">
      <Panel
        title={
          <div>
            <div className="label-micro flex items-center gap-2">
              <ClipboardList className="h-3.5 w-3.5 text-accent-700" />{tt("Parcours de recrutement")}</div>
            <h3 className="mt-2 font-display text-2xl text-ink-900">{tt("Entretiens et décisions")}</h3>
          </div>
        }
        subtitle={
          sessions.length
            ? tt("{{count}} entretien(s) dans la file", { count: sessions.length })
            : tt("Aucun entretien planifié")
        }
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={loading}
              onClick={() => void load()}
            >
              {!loading && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser")}</Button>

            <Button variant="accent" size="sm" onClick={() => setStartOpen(true)}>
              <Play className="h-3.5 w-3.5" fill="currentColor" />{tt("Démarrer les entretiens")}</Button>
          </div>
        }
      >
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-ink-500">
            <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-700" />{tt("Chargement de la file d’entretiens…")}</div>
        ) : !sessions.length ? (
          <EmptyState
            icon={Users}
            title={tt("Aucun entretien planifié")}
            description={tt("Sélectionnez les candidats retenus pour créer une file d’entretiens et lancer le suivi RH.")}
            action={
              <Button variant="accent" onClick={() => setStartOpen(true)}>
                <Play className="h-4 w-4" fill="currentColor" />{tt("Créer la file d’entretiens")}</Button>
            }
          />
        ) : (
          <div className="grid gap-5 xl:grid-cols-[290px_minmax(0,1fr)]">
            <aside className="overflow-hidden rounded-lg border border-ink-200 bg-white shadow-flat">
              <div className="border-b border-ink-200 bg-gradient-to-b from-ink-50 to-white px-4 py-4">
                <div className="label-micro">{tt("File d’entretien")}</div>
                <p className="mt-1 text-xs text-ink-500">{tt("Triée selon l’ordre défini à la création.")}</p>
              </div>

              <div className="max-h-[640px] overflow-y-auto p-2">
                {sessions.map((session, index) => {
                  const status = getStatusMeta(session.statut);
                  const active = session.id === selectedSessionId;
                  const candidateName =
                    candidatNames.get(session.candidat_id) ??
                    session.candidat_id;

                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => setSelectedSessionId(session.id)}
                      className={`mb-1 w-full rounded-md border p-3 text-start transition-all last:mb-0 focus-visible:outline-none focus-visible:shadow-focus ${
                        active
                          ? "border-accent-400 bg-accent-50 shadow-flat"
                          : "border-transparent hover:border-ink-200 hover:bg-ink-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                            active
                              ? "border border-accent-600 bg-accent-400 text-ink-900"
                              : "bg-ink-900 text-white"
                          }`}
                        >
                          {index + 1}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900">
                            {candidateName}
                          </span>
                          <span className={`mt-2 inline-flex ${status.className}`}>
                            {status.label}
                          </span>
                        </span>

                        <ChevronRight
                          className={`mt-1 h-4 w-4 shrink-0 ${
                            active ? "text-accent-700" : "text-ink-300"
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {selectedSession && (
              <InterviewWorkspace
                key={selectedSession.id}
                session={selectedSession}
                candidateName={
                  candidatNames.get(selectedSession.candidat_id) ??
                  selectedSession.candidat_id
                }
                onQueueChanged={load}
              />
            )}
          </div>
        )}
      </Panel>

      {startOpen && (
        <StartInterviewDialog
          campagneId={campagneId}
          candidats={candidats}
          grilles={grilles}
          onClose={() => setStartOpen(false)}
          onStarted={async (firstSessionId) => {
            setStartOpen(false);
            await load();

            if (firstSessionId) {
              setSelectedSessionId(firstSessionId);
            }
          }}
        />
      )}
    </section>
  );
}

function StartInterviewDialog({
  campagneId,
  candidats,
  grilles,
  onClose,
  onStarted,
}: {
  campagneId: string;
  candidats: CandidatResume[];
  grilles: GrilleEntretien[];
  onClose: () => void;
  onStarted: (firstSessionId?: string | null) => void | Promise<void>;
}) {
  const recommendedIds = useMemo(
    () =>
      candidats
        .filter((candidat) => (candidat.score_global ?? 0) >= 45)
        .map((candidat) => candidat.candidat_id),
    [candidats],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(recommendedIds);
  const [grilleId, setGrilleId] = useState("");
  const [busy, setBusy] = useState(false);

  const toggleCandidate = (candidatId: string) => {
    setSelectedIds((current) =>
      current.includes(candidatId)
        ? current.filter((id) => id !== candidatId)
        : [...current, candidatId],
    );
  };

  const launch = async () => {
    if (!selectedIds.length) {
      toast.error(tt("Sélectionnez au moins un candidat."));
      return;
    }

    setBusy(true);

    try {
      const response = await demarrerEntretiens(campagneId, {
        candidat_ids: selectedIds,
        grille_id: grilleId || undefined,
      });

      toast.success(
        response.sessions_creees
          ? tt("{{sessions_creees}} entretien(s) ajouté(s) à la file", { sessions_creees: response.sessions_creees })
          : tt("Les candidats sélectionnés ont déjà une session active."),
      );

      await onStarted(response.premiere_session_id);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de démarrer les entretiens."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-ink-900/35 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={tt("Créer la file d’entretiens")}
        onMouseDown={(event) => event.stopPropagation()}
        className="panel flex max-h-[88vh] w-full max-w-2xl flex-col animate-slide-up"
      >
        <header className="border-b border-ink-200 bg-gradient-to-b from-ink-50 to-white px-6 py-5">
          <div className="label-micro">{tt("Étape suivante")}</div>
          <h2 className="mt-2 text-2xl">{tt("Créer la file d’entretiens")}</h2>
          <p className="mt-2 text-sm text-ink-600">{tt("Les candidats avec un score supérieur ou égal à 45 sont présélectionnés.")}</p>
        </header>

        <div className="max-h-[58vh] space-y-5 overflow-y-auto px-6 py-6">
          <Field label={tt("Grille d’évaluation")}>
            <Select
              value={grilleId}
              onChange={(event) => setGrilleId(event.target.value)}
            >
              <option value="">{tt("Sans grille pour le moment")}</option>
              {grilles.map((grille) => (
                <option key={grille.id} value={grille.id}>
                  {grille.nom}
                  {grille.campagne_id ? tt(" · dédiée à cette campagne") : ""}
                </option>
              ))}
            </Select>
          </Field>

          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="label-micro">{tt("Candidats à convoquer")}</div>
                <p className="mt-1 text-sm text-ink-600">{tt("{{length}} candidat(s) sélectionné(s)", { length: selectedIds.length })}</p>
              </div>

              <Button
                variant="link"
                type="button"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === candidats.length
                      ? []
                      : candidats.map((candidat) => candidat.candidat_id),
                  )
                }
              >
                {selectedIds.length === candidats.length
                  ? tt("Tout désélectionner")
                  : tt("Tout sélectionner")}
              </Button>
            </div>

            <div className="mt-4 overflow-hidden rounded-lg border border-ink-200">
              {candidats.map((candidat) => {
                const checked = selectedIds.includes(candidat.candidat_id);
                const score = Math.round(candidat.score_global ?? 0);

                return (
                  <label
                    key={candidat.candidat_id}
                    className="flex cursor-pointer items-center gap-3 border-b border-ink-150 bg-white px-4 py-3 transition-colors last:border-b-0 hover:bg-accent-50/50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCandidate(candidat.candidat_id)}
                      className="h-4 w-4 rounded border-ink-300 text-accent-600 focus:ring-accent-500"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">
                        {candidat.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink-500">
                        {candidat.category || tt("Candidature spontanée")}
                      </span>
                    </span>

                    <span className="font-mono text-xl font-semibold text-ink-900">
                      {score}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        <footer className="flex justify-end gap-2 border-t border-ink-200 bg-ink-50/60 px-6 py-4">
          <Button variant="outline" type="button" onClick={onClose}>{tt("Annuler")}</Button>

          <Button
            variant="accent"
            type="button"
            loading={busy}
            disabled={!selectedIds.length}
            onClick={() => void launch()}
          >
            {!busy && <Play className="h-4 w-4" fill="currentColor" />}{tt("Créer la file")}</Button>
        </footer>
      </section>
    </div>
  );
}

function InterviewWorkspace({
  session,
  candidateName,
  onQueueChanged,
}: {
  session: SessionEntretien;
  candidateName: string;
  onQueueChanged: () => void | Promise<void>;
}) {
  const [dossier, setDossier] = useState<DossierEntretien | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingCritereId, setSavingCritereId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [synthesisTaskId, setSynthesisTaskId] = useState<string | null>(null);
  const [decision, setDecision] = useState<DecisionRh | "">(
    session.decision_rh ?? "",
  );
  const [decisionNotes, setDecisionNotes] = useState(
    session.decision_rh_notes ?? "",
  );
  const [savingDecision, setSavingDecision] = useState(false);

  const loadDossier = useCallback(async () => {
    setLoading(true);

    try {
      const data = await getDossierEntretien(session.id);
      setDossier(data);
      setDecision(data.session.decision_rh ?? "");
      setDecisionNotes(data.session.decision_rh_notes ?? "");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Dossier indisponible."),
      );
    } finally {
      setLoading(false);
    }
  }, [session.id]);

  useEffect(() => {
    void loadDossier();
  }, [loadDossier]);

  useEffect(() => {
    if (!synthesisTaskId) return;

    const checkTask = async () => {
      try {
        const task = await getRecrutementTaskResult(synthesisTaskId);
        const state = String(task.status || "").toUpperCase();

        if (
          state === "SUCCESS" ||
          state === "SUCCÈS" ||
          state === "TERMINE"
        ) {
          setSynthesisTaskId(null);
          await loadDossier();
          await onQueueChanged();
          toast.success(tt("La synthèse IA est prête."));
        }

        if (
          state === "FAILURE" ||
          state === "ERROR" ||
          state === "ECHEC"
        ) {
          setSynthesisTaskId(null);
          toast.error(task.error || tt("La génération de la synthèse a échoué."));
          await loadDossier();
        }
      } catch {
        // Le prochain cycle de polling réessaiera.
      }
    };

    void checkTask();

    const interval = window.setInterval(() => void checkTask(), 2500);

    return () => window.clearInterval(interval);
  }, [loadDossier, onQueueChanged, synthesisTaskId]);

  const saveAnswer = async (
    critereId: string,
    answer: ReponseCritereEntretien,
  ) => {
    if (!dossier) return;

    const previous = dossier;

    setDossier({
      ...dossier,
      session: {
        ...dossier.session,
        statut:
          dossier.session.statut === "a_faire"
            ? "en_cours"
            : dossier.session.statut,
        reponses_grille: {
          ...dossier.session.reponses_grille,
          [critereId]: {
            ...dossier.session.reponses_grille[critereId],
            ...answer,
          },
        },
      },
    });

    setSavingCritereId(critereId);

    try {
      await enregistrerReponsesEntretien(session.id, {
        [critereId]: {
          ...previous.session.reponses_grille[critereId],
          ...answer,
        },
      });
    } catch (error) {
      setDossier(previous);
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’enregistrer la réponse."),
      );
    } finally {
      setSavingCritereId(null);
    }
  };

  const addNote = async () => {
    const contenu = noteText.trim();

    if (!contenu) return;

    setSavingNote(true);

    try {
      await ajouterNoteEntretien(session.id, contenu);
      setNoteText("");
      await loadDossier();
      toast.success(tt("Note ajoutée au dossier."));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’ajouter la note."),
      );
    } finally {
      setSavingNote(false);
    }
  };

  const finishInterview = async () => {
    if (
      !window.confirm(
        tt("Terminer cet entretien et lancer la synthèse IA du dossier ?"),
      )
    ) {
      return;
    }

    setFinishing(true);

    try {
      const response = await terminerEntretien(session.id);
      setSynthesisTaskId(response.synthese_task_id);
      await loadDossier();
      await onQueueChanged();
      toast.success(tt("Entretien terminé. La synthèse IA est en cours."));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de terminer l’entretien."),
      );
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
      await enregistrerDecisionEntretien(session.id, {
        decision_rh: decision,
        decision_rh_notes: decisionNotes,
      });

      toast.success(tt("Décision RH enregistrée."));
      await loadDossier();
      await onQueueChanged();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’enregistrer la décision."),
      );
    } finally {
      setSavingDecision(false);
    }
  };

  if (loading && !dossier) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-ink-200 bg-white text-sm text-ink-500 shadow-flat">
        <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-700" />{tt("Chargement du dossier d’entretien…")}</div>
    );
  }

  if (!dossier) {
    return (
      <EmptyState
        icon={ClipboardList}
        title={tt("Dossier indisponible")}
        description={tt("Aucun dossier pour cet entretien.")}
      />
    );
  }

  const currentSession = dossier.session;
  const status = getStatusMeta(currentSession.statut);
  const grille = dossier.grille;
  const answers = currentSession.reponses_grille ?? {};
  const synthesis = currentSession.synthese_ia;
  const isClosed = currentSession.statut === "clos";

  return (
    <article className="space-y-5">
      <Panel
        title={
          <div>
            <div className="label-micro">{tt("Dossier d’entretien")}</div>
            <h3 className="mt-1 truncate text-3xl">
              {dossier.candidat?.name || candidateName}
            </h3>
          </div>
        }
        subtitle={
          <>
            {dossier.candidat?.category || tt("Candidature")}
            {currentSession.date_debut
              ? tt("· commencé le {{formatDateTime}}", { formatDateTime: formatDateTime(currentSession.date_debut) })
              : ""}
          </>
        }
        action={
          <span className={status.className}>
            {synthesisTaskId ? tt("Analyse IA en cours") : status.label}
          </span>
        }
      >
        {dossier.rapport_scoring?.score_global != null && (
          <div className="inline-flex items-center gap-3 rounded-md border border-ink-200 bg-ink-50 px-3 py-2">
            <Sparkles className="h-4 w-4 text-accent-700" />
            <span className="text-xs font-semibold text-ink-600">{tt("Score du CV")}</span>
            <span className="font-mono text-xl font-semibold text-ink-900">
              {Math.round(Number(dossier.rapport_scoring.score_global) || 0)}
            </span>
          </div>
        )}
      </Panel>

      <PlanifierEntretienCard
        sessionId={currentSession.id}
        disabled={isClosed}
      />

      <Panel
        title={
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-accent-700" />{tt("Évaluation")}</div>
        }
        subtitle={grille?.nom || tt("Notes libres — aucune grille sélectionnée")}
      >
        {grille?.criteres?.length ? (
          <div className="space-y-5">
            {grille.criteres.map((critere) => (
              <InterviewCriterion
                key={critere.id}
                critere={critere}
                answer={answers[critere.id]}
                saving={savingCritereId === critere.id}
                disabled={isClosed}
                onChange={(answer) => void saveAnswer(critere.id, answer)}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-ink-500">{tt("Aucune grille n’est liée à cette session. Vous pouvez tout de même conserver des notes libres et prendre une décision RH.")}</p>
        )}
      </Panel>

      <Panel
        title={
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-accent-700" />{tt("Notes du recruteur")}</div>
        }
        subtitle={tt("Observations pendant l’entretien")}
      >
        {dossier.notes.length > 0 && (
          <div className="space-y-3">
            {dossier.notes.map((note) => (
              <article
                key={note.id}
                className="rounded-md border border-ink-200 bg-ink-50 p-4"
              >
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
                  {note.contenu}
                </p>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-wide text-ink-400">
                  {note.auteur || tt("RH")} · {formatDateTime(note.created_at)}
                </p>
              </article>
            ))}
          </div>
        )}

        {!isClosed && (
          <div className={dossier.notes.length ? "mt-5" : ""}>
            <Textarea
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder={tt("Ajouter une observation, un point fort, une réserve ou une information à vérifier…")}
              className="min-h-[112px]"
            />
            <div className="mt-3 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                loading={savingNote}
                disabled={!noteText.trim()}
                onClick={() => void addNote()}
              >
                {!savingNote && <MessageSquare className="h-3.5 w-3.5" />}{tt("Ajouter la note")}</Button>
            </div>
          </div>
        )}
      </Panel>

      <Panel
        title={tt("Synthèse de l’entretien")}
        subtitle={tt("Aide à la décision IA")}
        action={
          !isClosed && !synthesis ? (
            <Button
              variant="primary"
              size="sm"
              loading={finishing || Boolean(synthesisTaskId)}
              disabled={Boolean(synthesisTaskId)}
              onClick={() => void finishInterview()}
            >
              {!finishing && !synthesisTaskId && (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {synthesisTaskId
                ? tt("Analyse IA en cours…")
                : tt("Terminer et générer la synthèse")}
            </Button>
          ) : undefined
        }
      >
        {synthesis ? (
          <div className="space-y-4">
            <div className="rounded-md border border-accent-300 bg-accent-50 p-4">
              <div className="label-micro text-accent-800">{tt("Recommandation IA")}</div>
              <p className="mt-2 text-sm font-semibold capitalize text-ink-900">
                {synthesis.recommandation?.replaceAll("_", " ")}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                {synthesis.justification}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <SynthesisList
                title={tt("Points forts")}
                items={synthesis.points_forts}
                tone="success"
              />
              <SynthesisList
                title={tt("Points de vigilance")}
                items={synthesis.points_vigilance}
                tone="warning"
              />
            </div>

            {synthesis.coherence_cv_entretien && (
              <div className="rounded-md border border-ink-200 bg-ink-50 p-4">
                <div className="label-micro">{tt("Cohérence CV / entretien")}</div>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  {synthesis.coherence_cv_entretien}
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-ink-500">{tt("Terminez l’entretien pour générer une synthèse qui croise le CV, le scoring, la grille et vos notes.")}</p>
        )}
      </Panel>

      <Panel
        title={tt("Décision finale")}
        subtitle={tt("La recommandation IA est une aide. La décision finale appartient toujours au RH.")}
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <DecisionButton
            value="recrute"
            label={tt("Recruter")}
            active={decision === "recrute"}
            disabled={isClosed}
            onClick={() => setDecision("recrute")}
          />
          <DecisionButton
            value="a_revoir"
            label={tt("À revoir")}
            active={decision === "a_revoir"}
            disabled={isClosed}
            onClick={() => setDecision("a_revoir")}
          />
          <DecisionButton
            value="en_attente"
            label={tt("En attente")}
            active={decision === "en_attente"}
            disabled={isClosed}
            onClick={() => setDecision("en_attente")}
          />
          <DecisionButton
            value="refuse"
            label={tt("Refuser")}
            active={decision === "refuse"}
            disabled={isClosed}
            onClick={() => setDecision("refuse")}
          />
        </div>

        <Textarea
          value={decisionNotes}
          disabled={isClosed}
          onChange={(event) => setDecisionNotes(event.target.value)}
          placeholder={tt("Motif ou commentaire de décision (optionnel)")}
          className="mt-4 min-h-[96px]"
        />

        {!isClosed && (
          <div className="mt-4 flex justify-end">
            <Button
              variant="accent"
              loading={savingDecision}
              disabled={!decision}
              onClick={() => void saveDecision()}
            >
              {!savingDecision && <Check className="h-4 w-4" strokeWidth={3} />}{tt("Enregistrer la décision")}</Button>
          </div>
        )}
      </Panel>

      {dossier.candidat?.cv_text && (
        <details className="panel overflow-hidden">
          <summary className="flex cursor-pointer items-center gap-2 px-5 py-4 text-sm font-semibold text-ink-800">
            <FileText className="h-4 w-4 text-accent-700" />{tt("Consulter le texte extrait du CV")}</summary>
          <div className="border-t border-ink-200 bg-ink-50/50 px-5 py-4">
            <p className="max-h-72 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-ink-600">
              {dossier.candidat.cv_text}
            </p>
          </div>
        </details>
      )}
    </article>
  );
}

function InterviewCriterion({
  critere,
  answer,
  saving,
  disabled,
  onChange,
}: {
  critere: CritereEntretien;
  answer?: ReponseCritereEntretien;
  saving: boolean;
  disabled: boolean;
  onChange: (answer: ReponseCritereEntretien) => void;
}) {
  return (
    <section className="border-b border-ink-150 pb-5 last:border-b-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink-900">
            {critere.libelle}
          </p>
          {critere.description && (
            <p className="mt-1 text-xs leading-relaxed text-ink-500">
              {critere.description}
            </p>
          )}
        </div>
        {saving && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent-700" />
        )}
      </div>

      {critere.type === "note_5" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((score) => {
            const active = Number(answer?.valeur) === score;

            return (
              <button
                key={score}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ valeur: score })}
                className={`flex h-9 w-9 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-all disabled:opacity-50 ${
                  active
                    ? "border-accent-600 bg-accent-400 text-ink-900 shadow-flat"
                    : "border-ink-300 bg-white text-ink-600 hover:border-accent-400 hover:bg-accent-50"
                }`}
              >
                {score}
              </button>
            );
          })}
        </div>
      )}

      {critere.type === "oui_non" && (
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ valeur: true })}
            className={`rounded-md border px-4 py-2 text-xs font-semibold transition-all disabled:opacity-50 ${
              answer?.valeur === true
                ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                : "border-ink-300 bg-white text-ink-600 hover:border-emerald-300"
            }`}
          >{tt("Oui")}</button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ valeur: false })}
            className={`rounded-md border px-4 py-2 text-xs font-semibold transition-all disabled:opacity-50 ${
              answer?.valeur === false
                ? "border-rose-400 bg-rose-50 text-rose-800"
                : "border-ink-300 bg-white text-ink-600 hover:border-rose-300"
            }`}
          >{tt("Non")}</button>
        </div>
      )}

      {critere.type === "texte_libre" && (
        <Textarea
          value={typeof answer?.valeur === "string" ? answer.valeur : ""}
          disabled={disabled}
          onBlur={(event) => onChange({ valeur: event.target.value })}
          onChange={() => undefined}
          placeholder={tt("Réponse libre…")}
          className="mt-4 min-h-[96px]"
        />
      )}

      <Input
        value={answer?.commentaire ?? ""}
        disabled={disabled}
        onChange={(event) =>
          onChange({
            ...answer,
            commentaire: event.target.value,
          })
        }
        placeholder={tt("Commentaire facultatif…")}
        className="mt-3 bg-ink-50 text-xs"
      />
    </section>
  );
}

function SynthesisList({
  title,
  items,
  tone,
}: {
  title: string;
  items?: string[];
  tone: "success" | "warning";
}) {
  const colors =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border-amber-200 bg-amber-50 text-amber-900";

  return (
    <section className={`rounded-md border p-4 ${colors}`}>
      <div className="label-micro !text-current">{title}</div>

      {items?.length ? (
        <ul className="mt-3 space-y-2 text-xs leading-relaxed">
          {items.map((item) => (
            <li key={item} className="flex gap-2">
              <span aria-hidden="true">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs opacity-70">{tt("Aucun élément renseigné.")}</p>
      )}
    </section>
  );
}

function DecisionButton({
  value,
  label,
  active,
  disabled,
  onClick,
}: {
  value: DecisionRh;
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const tones: Record<DecisionRh, string> = {
    recrute: "border-emerald-400 bg-emerald-50 text-emerald-800",
    a_revoir: "border-amber-400 bg-amber-50 text-amber-800",
    en_attente: "border-accent-400 bg-accent-50 text-accent-800",
    refuse: "border-rose-400 bg-rose-50 text-rose-800",
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`h-10 rounded-md border px-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-50 ${
        active
          ? `${tones[value]} shadow-flat`
          : "border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50"
      }`}
    >
      {label}
    </button>
  );
}

function PlanifierEntretienCard({
  sessionId,
  disabled,
}: {
  sessionId: string;
  disabled: boolean;
}) {
  const [creneau, setCreneau] = useState("");
  const [dureeMinutes, setDureeMinutes] = useState("");
  const [lieuOuLien, setLieuOuLien] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!creneau) {
      toast.error(tt("Renseignez un créneau."));
      return;
    }

    const parsedDate = new Date(creneau);

    if (Number.isNaN(parsedDate.getTime())) {
      toast.error(tt("Le créneau est invalide."));
      return;
    }

    setSaving(true);

    try {
      const result = await planifierEntretien(sessionId, {
        creneau: parsedDate.toISOString(),
        ...(dureeMinutes
          ? { duree_minutes: Number(dureeMinutes) }
          : {}),
        ...(lieuOuLien ? { lieu_ou_lien: lieuOuLien } : {}),
      });

      toast.success(result.message || tt("Convocation envoyée."));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de planifier l’entretien."),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel
      title={
        <div className="flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-accent-700" />{tt("Convocation")}</div>
      }
      subtitle={tt("Enregistrement du creneau, génère l’invitation ICS et envoie la convocation au candidat.")}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tt("Créneau")}>
          <Input
            type="datetime-local"
            value={creneau}
            disabled={disabled}
            onChange={(event) => setCreneau(event.target.value)}
          />
        </Field>

        <Field
          label={tt("Durée en minutes")}
          hint={tt("Valeur définie  si vide.")}
        >
          <Input
            type="number"
            value={dureeMinutes}
            disabled={disabled}
            onChange={(event) => setDureeMinutes(event.target.value)}
          />
        </Field>

        <Field label={tt("Lieu ou lien")} className="sm:col-span-2">
          <Input
            value={lieuOuLien}
            disabled={disabled}
            onChange={(event) => setLieuOuLien(event.target.value)}
          />
        </Field>
      </div>

      <div className="mt-5 flex justify-end">
        <Button
          variant="accent"
          loading={saving}
          disabled={disabled}
          onClick={() => void submit()}
        >
          {!saving && <CalendarPlus className="h-4 w-4" />}{tt("Planifier et envoyer")}</Button>
      </div>
    </Panel>
  );
}