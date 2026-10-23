import React, { useState } from "react";
import { ArrowRight, Loader2, RefreshCw, Users, Zap } from "lucide-react";
import toast from "react-hot-toast";
import {
  scorerTous,
  type Campagne,
  type CandidatResume } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { CandidateCard } from "./CandidateCard";
import { CandidateCvPanel } from "./CandidateCvPanel";
import { JobSummaryPanel } from "./JobSummaryPanel";
import { errorMessage } from "./recrutementDisplay";

type CandidatesStepProps = {
  campagne: Campagne;
  candidats: CandidatResume[];
  loading: boolean;
  scoringId: string | null;
  onScore: (candidatId: string) => void;
  onReload: () => void | Promise<void>;
  onNext: () => void;
};

export function CandidatesStep({
  campagne,
  candidats,
  loading,
  scoringId,
  onScore,
  onReload,
  onNext
}: CandidatesStepProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scoringAll, setScoringAll] = useState(false);
  const selected =
  candidats.find((candidat) => candidat.candidat_id === selectedId) ?? null;

  const scoreAll = async () => {
    setScoringAll(true);
    try {
      const result = await scorerTous(campagne.id);
      toast.success(
        `${result.lances} scoring(s) lancé(s) · ${result.ignores} ignoré(s)`
      );
      window.setTimeout(() => void onReload(), 1500);
    } catch (error) {
      toast.error(errorMessage(error, "Erreur de scoring."));
    } finally {
      setScoringAll(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
      <section aria-labelledby="candidats-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="candidats-title" className="font-display text-2xl text-ink-900">
              Candidatures reçues
            </h3>
            <p className="mt-1 text-sm text-ink-500">
              {candidats.length} candidature{candidats.length > 1 ? "s" : ""} ·
              reçues sur la boîte mail dédiée
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={loading}
              onClick={() => void onReload()}>
              
              {!loading && <RefreshCw className="h-3.5 w-3.5" />}
              Actualiser
            </Button>
            <Button
              variant="accent"
              size="sm"
              loading={scoringAll}
              disabled={!candidats.length}
              onClick={() => void scoreAll()}>
              
              {!scoringAll && <Zap className="h-3.5 w-3.5" />}
              Scorer tous
            </Button>
          </div>
        </div>

        {loading && !candidats.length ?
        <div className="flex items-center justify-center rounded-lg border border-ink-200 bg-white py-20 text-sm text-ink-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-600" />
            Chargement des candidats…
          </div> :
        candidats.length ?
        <ul className="space-y-2">
            {candidats.map((candidat) =>
          <li key={candidat.candidat_id}>
                <CandidateCard
              candidat={candidat}
              active={candidat.candidat_id === selectedId}
              scoring={scoringId === candidat.candidat_id}
              onOpen={() =>
              setSelectedId((current) =>
              current === candidat.candidat_id ?
              null :
              candidat.candidat_id
              )
              }
              onScore={() => onScore(candidat.candidat_id)} />
            
              </li>
          )}
          </ul> :

        <Panel>
            <EmptyState
            icon={Users}
            title="Aucune candidature"
            description="Les CV reçus par email apparaîtront ici après la relève. Utilisez « Relever les emails » en haut de page pour forcer la vérification." />
          
          </Panel>
        }

        {candidats.length > 0 &&
        <div className="flex flex-col gap-3 rounded-lg border border-ink-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-600">
              Candidatures scorées ? Classez-les pour constituer la shortlist.
            </p>
            <Button variant="primary" size="sm" onClick={onNext}>
              Classer les profils
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      </section>

      <aside className="lg:sticky lg:top-0">
        {selected ?
        <CandidateCvPanel
          key={selected.candidat_id}
          campagneId={campagne.id}
          candidat={selected}
          onClose={() => setSelectedId(null)} /> :


        <JobSummaryPanel campagne={campagne} />
        }
      </aside>
    </div>);

}