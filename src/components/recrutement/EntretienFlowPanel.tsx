import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Play, RefreshCw, UserPlus, Users } from "lucide-react";
import toast from "react-hot-toast";
import {
  getFileEntretiens,
  listGrillesEntretien,
  type CandidatResume,
  type GrilleEntretien,
  type SessionEntretien } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { InterviewQueue } from "./InterviewQueue";
import { InterviewWorkspace } from "./InterviewWorkspace";
import { StartInterviewDialog } from "./StartInterviewDialog";
import { errorMessage } from "./recrutementDisplay";

type EntretienFlowPanelProps = {
  campagneId: string;
  candidats: CandidatResume[];
};

export function EntretienFlowPanel({ campagneId, candidats }: EntretienFlowPanelProps) {
  const [sessions, setSessions] = useState<SessionEntretien[]>([]);
  const [grilles, setGrilles] = useState<GrilleEntretien[]>([]);
  const [loading, setLoading] = useState(true);
  const [startOpen, setStartOpen] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const candidatNames = useMemo(
    () =>
    new Map(
      candidats.map((candidat) => [candidat.candidat_id, candidat.name || "Candidat sans nom"])
    ),
    [candidats]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [queue, availableGrilles] = await Promise.all([
      getFileEntretiens(campagneId),
      listGrillesEntretien(campagneId)]
      );
      setSessions(queue);
      setGrilles(availableGrilles);
      setSelectedSessionId((current) => {
        if (current && queue.some((session) => session.id === current)) return current;
        return queue[0]?.id ?? null;
      });
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de charger la file d’entretiens."));
    } finally {
      setLoading(false);
    }
  }, [campagneId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedSession = sessions.find((session) => session.id === selectedSessionId) ?? null;
  const closedCount = sessions.filter((session) => session.statut === "clos").length;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl text-ink-900">Entretiens</h3>
          <p className="mt-1 text-sm text-ink-500">
            {sessions.length ?
            `${sessions.length} candidat${sessions.length > 1 ? "s" : ""} dans la file · ${closedCount} décision${closedCount > 1 ? "s" : ""} enregistrée${closedCount > 1 ? "s" : ""}` :
            "Convoquer, évaluer, obtenir la synthèse IA, puis décider."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" loading={loading} onClick={() => void load()}>
            {!loading && <RefreshCw className="h-3.5 w-3.5" />}
            Actualiser
          </Button>
          {sessions.length > 0 &&
          <Button variant="accent" size="sm" onClick={() => setStartOpen(true)}>
              <UserPlus className="h-3.5 w-3.5" />
              Ajouter des candidats
            </Button>
          }
        </div>
      </div>

      {loading && !sessions.length ?
      <Panel>
          <div className="flex items-center justify-center py-16 text-sm text-ink-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-700" />
            Chargement de la file d’entretiens…
          </div>
        </Panel> :
      !sessions.length ?
      <Panel>
          <EmptyState
          icon={Users}
          title="Aucun entretien planifié"
          description="Sélectionnez les candidats retenus pour créer la file d’entretiens. Chaque candidat suivra ensuite les étapes : convocation, évaluation, synthèse IA, décision."
          action={
          <Button variant="accent" onClick={() => setStartOpen(true)}>
                <Play className="h-4 w-4" fill="currentColor" />
                Créer la file d’entretiens
              </Button>
          } />
        
        </Panel> :

      <div className="grid gap-5 xl:grid-cols-[300px_minmax(0,1fr)] xl:items-start">
          <InterviewQueue
          sessions={sessions}
          selectedId={selectedSessionId}
          candidatNames={candidatNames}
          onSelect={setSelectedSessionId} />
        
          {selectedSession &&
        <InterviewWorkspace
          key={selectedSession.id}
          session={selectedSession}
          candidateName={
          candidatNames.get(selectedSession.candidat_id) ?? selectedSession.candidat_id
          }
          onQueueChanged={load}
          onSelectSession={setSelectedSessionId} />

        }
        </div>
      }

      {startOpen &&
      <StartInterviewDialog
        campagneId={campagneId}
        candidats={candidats}
        grilles={grilles}
        onClose={() => setStartOpen(false)}
        onStarted={async (firstSessionId) => {
          setStartOpen(false);
          await load();
          if (firstSessionId) setSelectedSessionId(firstSessionId);
        }} />

      }
    </section>);

}