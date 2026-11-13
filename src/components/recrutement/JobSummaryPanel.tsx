import React from "react";
import { MousePointerClick } from "lucide-react";
import type { Campagne } from "@/lib/scoring_rank_api";
import { Panel } from "@/components/ui/Panel";
import { tt } from '@/i18n/translate';

export function JobSummaryPanel({ campagne }: {campagne: Campagne;}) {
  const criteres = campagne.criteres_analyse;
  const hasCriteria = Boolean(
    criteres?.competences_requises?.length ||
    criteres?.experience_min != null ||
    criteres?.formation ||
    criteres?.langues?.length
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-lg border border-dashed border-ink-300 bg-white px-4 py-4">
        <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-accent-700" />
        <p className="text-sm leading-relaxed text-ink-600">{tt("Sélectionnez une candidature pour ouvrir son dossier : rapport de scoring, aperçu et téléchargement du CV.")}</p>
      </div>

      <Panel
        title={tt("Fiche du poste")}
        subtitle={campagne.description || tt("Aucune description renseignée.")}>
        
        {hasCriteria ?
        <dl className="space-y-4">
            {!!criteres?.competences_requises?.length &&
          <div>
                <dt className="label-micro">{tt("Compétences requises")}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {criteres.competences_requises.map((item) =>
              <span key={item} className="tag">
                      {item}
                    </span>
              )}
                </dd>
              </div>
          }
            {criteres?.experience_min != null &&
          <div>
                <dt className="label-micro">{tt("Expérience minimale")}</dt>
                <dd className="mt-1 text-sm font-semibold text-ink-900">{tt("{{experience_min}} an(s)", { experience_min: criteres.experience_min })}</dd>
              </div>
          }
            {criteres?.formation &&
          <div>
                <dt className="label-micro">{tt("Formation")}</dt>
                <dd className="mt-1 text-sm font-semibold text-ink-900">
                  {criteres.formation}
                </dd>
              </div>
          }
            {!!criteres?.langues?.length &&
          <div>
                <dt className="label-micro">{tt("Langues")}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {criteres.langues.map((item) =>
              <span key={item} className="tag">
                      {item}
                    </span>
              )}
                </dd>
              </div>
          }
          </dl> :

        <p className="text-sm text-ink-500">{tt("Aucun critère d’analyse renseigné pour cette campagne.")}</p>
        }
      </Panel>
    </div>);

}