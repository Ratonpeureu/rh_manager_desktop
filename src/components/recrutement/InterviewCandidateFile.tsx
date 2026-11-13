import React from "react";
import { FileText } from "lucide-react";
import type { DossierEntretien } from "@/lib/scoring_rank_api";
import type { ScoreData } from "@/lib/scoring_types";
import { EmptyState } from "@/components/ui/Panel";
import { ScoreCv } from "./ScoreCv";
import { tt } from '@/i18n/translate';

export function InterviewCandidateFile({ dossier }: {dossier: DossierEntretien;}) {
  const cvText = dossier.candidat?.cv_text;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section>
        <h4 className="text-lg font-semibold text-ink-900">{tt("Rapport de scoring")}</h4>
        <div className="mt-4">
          {dossier.rapport_scoring ?
          <ScoreCv data={dossier.rapport_scoring as ScoreData} /> :

          <EmptyState
            icon={FileText}
            title={tt("Rapport indisponible")}
            description={tt("Aucun rapport de scoring pour ce candidat.")} />

          }
        </div>
      </section>
      <section>
        <h4 className="text-lg font-semibold text-ink-900">{tt("Texte extrait du CV")}</h4>
        {cvText ?
        <div className="mt-4 max-h-[70vh] overflow-y-auto rounded-lg border border-ink-200 bg-white p-4">
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-ink-600">{cvText}</p>
          </div> :

        <p className="mt-4 text-sm text-ink-500">{tt("Aucun texte de CV renvoyé .")}</p>
        }
      </section>
    </div>);

}