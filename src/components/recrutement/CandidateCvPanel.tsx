import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Eye, EyeOff, FileText, Loader2, RefreshCw, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  downloadCvCandidat,
  getRapportCandidat,
  previewCvCandidat,
  type CandidatResume,
  type RapportComplet } from
"@/lib/scoring_rank_api";
import type { ScoreData } from "@/lib/scoring_types";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Panel";
import { ScoreCv } from "./ScoreCv";
import { errorMessage, getInitials } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

export function CandidateCvPanel({
  campagneId,
  candidat,
  onClose




}: {campagneId: string;candidat: CandidatResume;onClose: () => void;}) {
  const [report, setReport] = useState<RapportComplet | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await getRapportCandidat(campagneId, candidat.candidat_id));
    } catch (error) {
      toast.error(errorMessage(error, "Rapport indisponible."));
    } finally {
      setLoading(false);
    }
  }, [campagneId, candidat.candidat_id]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const togglePreview = async () => {
    if (preview) {
      setPreviewOpen((current) => !current);
      return;
    }
    setPreviewLoading(true);
    try {
      const result = await previewCvCandidat(campagneId, candidat.candidat_id);
      setPreview(result.preview_b64);
      setPreviewOpen(true);
    } catch (error) {
      toast.error(errorMessage(error, "Aperçu indisponible."));
    } finally {
      setPreviewLoading(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    try {
      await downloadCvCandidat(campagneId, candidat.candidat_id);
    } catch (error) {
      toast.error(errorMessage(error, "Téléchargement impossible."));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="panel overflow-hidden" aria-label={tt("Dossier de {{name}}", { name: candidat.name })}>
      <header className="flex items-start gap-3 border-b border-ink-200 px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-400 font-mono text-sm font-bold text-ink-900">
          {getInitials(candidat.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="label-micro">{tt("Dossier candidat")}</p>
          <h3 className="truncate text-lg font-semibold text-ink-900">
            {candidat.name}
          </h3>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label={tt("Fermer le dossier")}>
          
          <X className="h-4 w-4" />
        </Button>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-ink-200 bg-ink-50/60 px-5 py-3">
        <Button
          variant="outline"
          size="sm"
          disabled={!candidat.has_cv}
          loading={previewLoading}
          onClick={() => void togglePreview()}>
          
          {!previewLoading && (
          previewOpen ?
          <EyeOff className="h-3.5 w-3.5" /> :

          <Eye className="h-3.5 w-3.5" />)
          }
          {previewOpen ? tt("Masquer l’aperçu") : tt("Aperçu du CV")}
        </Button>
        <Button
          variant="accent"
          size="sm"
          disabled={!candidat.has_cv}
          loading={downloading}
          onClick={() => void download()}>
          
          {!downloading && <Download className="h-3.5 w-3.5" />}{tt("Télécharger le CV")}</Button>
        <Button
          variant="ghost"
          size="sm"
          loading={loading}
          onClick={() => void loadReport()}>
          
          {!loading && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser le rapport")}</Button>
      </div>

      <div className="space-y-4 p-5">
        <AnimatePresence initial={false}>
          {previewOpen && preview &&
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden">
            
              <img
              src={`data:image/png;base64,${preview}`}
              alt={tt("Aperçu du CV de {{name}}", { name: candidat.name })}
              className="w-full rounded-md border border-ink-200 bg-white" />
            
            </motion.div>
          }
        </AnimatePresence>

        {loading && !report ?
        <div className="flex items-center justify-center py-16 text-sm text-ink-500">
            <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-600" />{tt("Chargement du rapport…")}</div> :
        report ?
        <ScoreCv data={report as ScoreData} /> :

        <EmptyState
          icon={FileText}
          title={tt("Rapport indisponible")}
          description={tt("Aucun rapport pour ce candidat. Lancez le scoring depuis la liste.")} />

        }
      </div>
    </section>);

}