import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { Play, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  demarrerEntretiens,
  type CandidatResume,
  type GrilleEntretien } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { errorMessage, getInitials } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

export function StartInterviewDialog({
  campagneId,
  candidats,
  grilles,
  onClose,
  onStarted






}: {campagneId: string;candidats: CandidatResume[];grilles: GrilleEntretien[];onClose: () => void;onStarted: (firstSessionId?: string | null) => void | Promise<void>;}) {
  const recommendedIds = useMemo(
    () =>
    candidats.
    filter((candidat) => (candidat.score_global ?? 0) >= 45).
    map((candidat) => candidat.candidat_id),
    [candidats]
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(recommendedIds);
  const [grilleId, setGrilleId] = useState("");
  const [busy, setBusy] = useState(false);

  const toggleCandidate = (candidatId: string) => {
    setSelectedIds((current) =>
    current.includes(candidatId) ?
    current.filter((id) => id !== candidatId) :
    [...current, candidatId]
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
        grille_id: grilleId || undefined
      });
      toast.success(
        response.sessions_creees ?
        tt("{{sessions_creees}} entretien(s) ajouté(s) à la file", { sessions_creees: response.sessions_creees }) :
        tt("Les candidats sélectionnés ont déjà une session active.")
      );
      await onStarted(response.premiere_session_id);
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de démarrer les entretiens."));
    } finally {
      setBusy(false);
    }
  };

  const allSelected = selectedIds.length === candidats.length && candidats.length > 0;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-ink-900/35 p-4 backdrop-blur-sm"
      onMouseDown={onClose}>
      
      <motion.section
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-interviews-title"
        onMouseDown={(event) => event.stopPropagation()}
        className="panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden">
        
        <header className="flex items-start justify-between gap-4 border-b border-ink-200 px-6 py-5">
          <div>
            <p className="label-micro">{tt("Entretiens")}</p>
            <h2 id="start-interviews-title" className="mt-1 font-display text-2xl">{tt("Qui souhaitez-vous rencontrer ?")}</h2>
            <p className="mt-1 text-sm text-ink-600">{tt("Les candidats avec un score supérieur ou égal à 45 sont présélectionnés.")}</p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={tt("Fermer")}>
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="space-y-6 overflow-y-auto px-6 py-6">
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">{tt("Candidats à convoquer")}</p>
                <p className="mt-0.5 text-xs text-ink-500">{tt("{{count}} sélectionné(s) sur {{length}}", { count: selectedIds.length, length: candidats.length })}</p>
              </div>
              {candidats.length > 0 &&
              <Button
                variant="link"
                type="button"
                onClick={() =>
                setSelectedIds(allSelected ? [] : candidats.map((candidat) => candidat.candidat_id))
                }>
                
                  {allSelected ? tt("Tout désélectionner") : tt("Tout sélectionner")}
                </Button>
              }
            </div>
            {candidats.length ?
            <ul className="mt-3 overflow-hidden rounded-lg border border-ink-200">
                {candidats.map((candidat) => {
                const checked = selectedIds.includes(candidat.candidat_id);
                return (
                  <li key={candidat.candidat_id} className="border-b border-ink-150 last:border-b-0">
                      <label
                      className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors duration-150 ${
                      checked ? "bg-accent-50/60" : "bg-white hover:bg-ink-50"}`
                      }>
                      
                        <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCandidate(candidat.candidat_id)}
                        className="h-4 w-4 rounded border-ink-300 text-accent-600 focus:ring-accent-500" />
                      
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ink-100 font-mono text-[11px] font-bold text-ink-700">
                          {getInitials(candidat.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900">
                            {candidat.name}
                          </span>
                          <span className="block truncate text-xs text-ink-500">
                            {candidat.category || tt("Candidature spontanée")}
                          </span>
                        </span>
                        <span className="font-mono text-lg font-semibold text-ink-900">
                          {Math.round(candidat.score_global ?? 0)}
                        </span>
                      </label>
                    </li>);

              })}
              </ul> :

            <p className="mt-3 rounded-lg border border-dashed border-ink-300 px-4 py-6 text-center text-sm text-ink-500">{tt("Aucune candidature reçue pour cette campagne.")}</p>
            }
          </section>

          <Field
            label={tt("Grille d’évaluation")}
            hint={tt("Facultatif : sans grille, vous pourrez tout de même prendre des notes.")}>
            
            <Select value={grilleId} onChange={(event) => setGrilleId(event.target.value)}>
              <option value="">{tt("Sans grille pour le moment")}</option>
              {grilles.map((grille) =>
              <option key={grille.id} value={grille.id}>
                  {grille.nom}
                  {grille.campagne_id ? tt(" · dédiée à cette campagne") : ""}
                </option>
              )}
            </Select>
          </Field>
        </div>

        <footer className="flex justify-end gap-2 border-t border-ink-200 bg-ink-50/60 px-6 py-4">
          <Button variant="outline" type="button" onClick={onClose}>{tt("Annuler")}</Button>
          <Button
            variant="accent"
            type="button"
            loading={busy}
            disabled={!selectedIds.length}
            onClick={() => void launch()}>
            
            {!busy && <Play className="h-4 w-4" fill="currentColor" />}{tt("Créer la file ({{length}})", { length: selectedIds.length })}</Button>
        </footer>
      </motion.section>
    </motion.div>,
    document.body
  );
}