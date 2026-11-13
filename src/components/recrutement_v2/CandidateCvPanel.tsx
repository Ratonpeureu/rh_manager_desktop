import React, { useEffect, useState } from "react";
import { Download, Eye, FileText, RefreshCw, X } from "lucide-react";
import toast from "react-hot-toast";

import {
  downloadCvCandidat,
  getRapportCandidat,
  previewCvCandidat,
  type CandidatResume,
  type RapportComplet,
} from "@/lib/scoring_rank_api";
import type { ScoreData } from "@/lib/scoring_types";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";

import { ScoreCv } from "./ScoreCv";
import { tt } from '@/i18n/translate';

export function CandidateCvPanel({
  campagneId,
  candidat,
  onClose,
}: {
  campagneId: string;
  candidat: CandidatResume;
  onClose: () => void;
}) {
  const [report, setReport] = useState<RapportComplet | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    setLoading(true);

    try {
      setReport(await getRapportCandidat(campagneId, candidat.candidat_id));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Rapport indisponible."),
      );
    } finally {
      setLoading(false);
    }
  };

  const loadPreview = async () => {
    try {
      const result = await previewCvCandidat(campagneId, candidat.candidat_id);
      setPreview(result.preview_b64);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Aperçu indisponible."),
      );
    }
  };

  useEffect(() => {
    void loadReport();
  }, [campagneId, candidat.candidat_id]);

  return (
    <Panel
      title={
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-accent-700" />{tt("Dossier de {{name}}", { name: candidat.name })}</div>
      }
      subtitle={tt("Rapport de scoring et documents reçus")}
      accent
      action={
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label={tt("Fermer le dossier")}
        >
          <X className="h-4 w-4" />
        </Button>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => void loadReport()}>
          <RefreshCw className="h-3.5 w-3.5" />{tt("Actualiser le rapport")}</Button>

        <Button
          variant="outline"
          size="sm"
          disabled={!candidat.has_cv}
          onClick={() => void loadPreview()}
        >
          <Eye className="h-3.5 w-3.5" />{tt("Aperçu CV")}</Button>

        <Button
          variant="accent"
          size="sm"
          disabled={!candidat.has_cv}
          onClick={() =>
            downloadCvCandidat(campagneId, candidat.candidat_id).catch(
              (error) =>
                toast.error(
                  error instanceof Error
                    ? error.message
                    : tt("Téléchargement impossible."),
                ),
            )
          }
        >
          <Download className="h-3.5 w-3.5" />{tt("Télécharger le CV")}</Button>
      </div>

      {preview && (
        <section className="mb-5 overflow-hidden rounded-md border border-ink-200 bg-ink-50">
          <div className="border-b border-ink-200 bg-white px-4 py-3">
            <div className="label-micro">{tt("Aperçu du CV")}</div>
          </div>
          <img
            src={`data:image/png;base64,${preview}`}
            alt={tt("Aperçu CV de {{name}}", { name: candidat.name })}
            className="w-full bg-white"
          />
        </section>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-ink-500">{tt("Chargement du rapport…")}</div>
      ) : report ? (
        <ScoreCv data={report as ScoreData} />
      ) : (
        <EmptyState
          icon={FileText}
          title={tt("Rapport indisponible")}
          description={tt("Aucun rapport pour ce candidat.")}
        />
      )}
    </Panel>
  );
}