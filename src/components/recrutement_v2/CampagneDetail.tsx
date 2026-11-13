import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ban,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  FileText,
  Inbox,
  ListChecks,
  Mail,
  MailCheck,
  RefreshCw,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  cloturerCampagne,
  forcerCheckEmails,
  getCampagne,
  listCandidats,
  scorerCandidat,
  type Campagne,
  type CandidatResume,
} from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";

import { AutomationPanel } from "./AutomationPanel";
import { CandidateCvPanel } from "./CandidateCvPanel";
import { CampaignMailboxPanel } from "./CampaignMailboxPanel";
import { EntretienFlowPanel } from "./EntretienFlowPanel";
import { RankingPanel } from "./RankingPanel";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type DetailTab =
  | "candidats"
  | "ranking"
  | "entretiens"
  | "automatisations"
  | "mailbox";

export function CampagneDetail({
  campagneId,
  onClose,
  onChanged,
}: {
  campagneId: string;
  onClose: () => void;
  onChanged: () => void | Promise<void>;
}) {
  const [campagne, setCampagne] = useState<Campagne | null>(null);
  const [candidats, setCandidats] = useState<CandidatResume[]>([]);
  const [loading, setLoading] = useState(true);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [scoringId, setScoringId] = useState<string | null>(null);
  const [selected, setSelected] = useState<CandidatResume | null>(null);
  const [tab, setTab] = useState<DetailTab>("candidats");

  const loadCampaign = useCallback(async () => {
    setLoading(true);

    try {
      setCampagne(await getCampagne(campagneId));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Campagne introuvable."),
      );
    } finally {
      setLoading(false);
    }
  }, [campagneId]);

  const loadCandidates = useCallback(async () => {
    setCandidatesLoading(true);

    try {
      setCandidats(await listCandidats(campagneId));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Erreur candidats."),
      );
      setCandidats([]);
    } finally {
      setCandidatesLoading(false);
    }
  }, [campagneId]);

  useEffect(() => {
    void loadCampaign();
    void loadCandidates();
  }, [loadCampaign, loadCandidates]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  const checkEmails = async () => {
    setBusy(true);

    try {
      const response = await forcerCheckEmails(campagneId);
      toast.success(response.message ?? tt("Relève des emails lancée."));
      window.setTimeout(loadCandidates, 1500);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Erreur de relève."),
      );
    } finally {
      setBusy(false);
    }
  };

  const closeCampaign = async () => {
    if (
      !window.confirm(
        tt("Clôturer cette campagne ? Le polling est arrêté et la boîte mail supprimée."),
      )
    ) {
      return;
    }

    setBusy(true);

    try {
      await cloturerCampagne(campagneId);
      toast.success(tt("Campagne clôturée."));
      await loadCampaign();
      await onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : tt("Erreur."));
    } finally {
      setBusy(false);
    }
  };

  const score = async (candidatId: string) => {
    setScoringId(candidatId);

    try {
      const response = await scorerCandidat(campagneId, candidatId);
      toast.success(response.message ?? tt("Scoring lancé."));
      window.setTimeout(loadCandidates, 1500);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Erreur scoring."),
      );
    } finally {
      setScoringId(null);
    }
  };

  const criteres = campagne?.criteres_analyse;

  return createPortal(
    <motion.aside
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{
        type: "tween",
        duration: 0.32,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="fixed inset-y-0 end-0 z-[100] flex w-full max-w-3xl flex-col border-s border-ink-200 bg-paper shadow-raise-lg"
      role="dialog"
      aria-modal="true"
      aria-label={tt("Détail de campagne")}
    >
      <header className="border-b border-ink-200 bg-white">
        <div className="relative overflow-hidden px-5 py-5">
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)",
              backgroundSize: "14px 14px",
            }}
          />

          <div className="relative flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent-600 bg-accent-400 text-ink-900 shadow-raise">
              <BriefcaseBusiness className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="label-micro">{tt("Campagne de recrutement")}</span>
                {campagne && <span className="tag-success">{campagne.statut}</span>}
              </div>

              <h2 className="mt-1 truncate text-2xl leading-tight">
                {campagne?.titre_poste ?? tt("Campagne")}
              </h2>

              {campagne?.departement && (
                <p className="mt-1 text-sm text-ink-600">
                  {campagne.departement}
                </p>
              )}
            </div>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={onClose}
              aria-label={tt("Fermer le détail")}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-ink-200 bg-ink-50/50 px-5 py-3">
          <div
            className="flex gap-1 overflow-x-auto pb-1"
            role="tablist"
            aria-label={tt("Contenu de la campagne")}
          >
            <DetailTabButton
              active={tab === "candidats"}
              onClick={() => setTab("candidats")}
              icon={<Users className="h-3.5 w-3.5" />}
              label={`Candidats${candidats.length ? ` · ${candidats.length}` : ""}`}
            />
            <DetailTabButton
              active={tab === "ranking"}
              onClick={() => setTab("ranking")}
              icon={<ListChecks className="h-3.5 w-3.5" />}
              label={tt("Ranking")}
            />
            <DetailTabButton
              active={tab === "entretiens"}
              onClick={() => setTab("entretiens")}
              icon={<CalendarDays className="h-3.5 w-3.5" />}
              label={tt("Entretiens")}
            />
            <DetailTabButton
              active={tab === "automatisations"}
              onClick={() => setTab("automatisations")}
              icon={<Sparkles className="h-3.5 w-3.5" />}
              label={tt("Automatisations")}
            />
            <DetailTabButton
              active={tab === "mailbox"}
              onClick={() => setTab("mailbox")}
              icon={<Inbox className="h-3.5 w-3.5" />}
              label={tt("Boîte mail")}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={busy}
              onClick={() => void checkEmails()}
            >
              {!busy && <MailCheck className="h-3.5 w-3.5" />}{tt("Relever les emails")}</Button>

            {campagne?.statut !== "cloturee" && (
              <Button
                variant="danger"
                size="sm"
                loading={busy}
                onClick={() => void closeCampaign()}
              >
                {!busy && <Ban className="h-3.5 w-3.5" />}{tt("Clôturer")}</Button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-5">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-sm text-ink-500">{tt("Chargement de la campagne…")}</div>
        ) : !campagne ? (
          <EmptyState
            icon={BriefcaseBusiness}
            title={tt("Campagne indisponible")}
          />
        ) : tab === "ranking" ? (
          <RankingPanel campagnes={[campagne]} campaignId={campagneId} />
        ) : tab === "entretiens" ? (
          <EntretienFlowPanel campagneId={campagneId} candidats={candidats} />
        ) : tab === "automatisations" ? (
          <AutomationPanel campagneId={campagneId} />
        ) : tab === "mailbox" ? (
          <CampaignMailboxPanel campagneId={campagneId} />
        ) : (
          <div className="space-y-5">
            <Panel
              title={tt("Résumé du poste")}
              subtitle={campagne.description || tt("Aucune description renseignée.")}
              action={
                campagne.date_fin ? (
                  <span className="tag">
                    <CalendarDays className="h-3 w-3" />
                    {new Date(campagne.date_fin).toLocaleDateString(appLocale())}
                  </span>
                ) : undefined
              }
            >
              <div className="flex flex-wrap gap-2">
                {criteres?.competences_requises?.map((item) => (
                  <span key={item} className="tag">
                    {item}
                  </span>
                ))}

                {criteres?.experience_min != null && (
                  <span className="tag">{tt("Expérience min. {{experience_min}} an(s)", { experience_min: criteres.experience_min })}</span>
                )}

                {campagne.email_dedie && (
                  <span className="tag-accent">
                    <Mail className="h-3 w-3" />
                    {campagne.email_dedie}
                  </span>
                )}
              </div>
            </Panel>

            <Panel
              title={tt("Candidats reçus")}
              subtitle={tt("Suivi des candidatures et scoring transmis .")}
              action={
                <Button
                  variant="outline"
                  size="sm"
                  loading={candidatesLoading}
                  onClick={() => void loadCandidates()}
                >
                  {!candidatesLoading && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser")}</Button>
              }
            >
              {candidatesLoading ? (
                <div className="py-16 text-center text-sm text-ink-500">{tt("Chargement des candidats…")}</div>
              ) : candidats.length ? (
                <div className="overflow-hidden rounded-md border border-ink-200">
                  <div className="hidden grid-cols-[minmax(0,1.5fr)_70px_minmax(120px,1fr)_auto] gap-3 border-b border-ink-200 bg-ink-100/70 px-4 py-3 md:grid">
                    <span className="label-micro">{tt("Candidat")}</span>
                    <span className="label-micro">{tt("Score")}</span>
                    <span className="label-micro">{tt("Statut")}</span>
                    <span className="label-micro text-end">{tt("Actions")}</span>
                  </div>

                  {candidats.map((candidat) => {
                    const dossierOpen =
                      selected?.candidat_id === candidat.candidat_id;
                    const scoreValue = Math.round(candidat.score_global ?? 0);

                    return (
                      <div
                        key={candidat.candidat_id}
                        className="border-b border-ink-150 last:border-b-0"
                      >
                        <div className="grid gap-4 bg-white px-4 py-4 transition-colors hover:bg-accent-50/40 md:grid-cols-[minmax(0,1.5fr)_70px_minmax(120px,1fr)_auto] md:items-center">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink-900">
                              {candidat.name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-ink-500">
                              {candidat.category || tt("Candidature spontanée")}
                            </p>
                          </div>

                          <div className="font-mono text-xl font-semibold text-ink-900">
                            {scoreValue}
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <span className="tag">
                              {candidat.verdict || tt("À analyser")}
                            </span>
                            <span className="tag">
                              {candidat.decision || tt("En attente")}
                            </span>
                            <span
                              className={
                                candidat.has_cv ? "tag-success" : "tag-danger"
                              }
                            >
                              <FileText className="h-3 w-3" />
                              {candidat.has_cv ? tt("CV reçu") : tt("Sans CV")}
                            </span>
                          </div>

                          <div className="flex justify-start gap-2 md:justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              loading={scoringId === candidat.candidat_id}
                              onClick={() => void score(candidat.candidat_id)}
                            >
                              {scoringId !== candidat.candidat_id && (
                                <Sparkles className="h-3.5 w-3.5" />
                              )}{tt("Score")}</Button>

                            <Button
                              variant="accent"
                              size="sm"
                              aria-expanded={dossierOpen}
                              onClick={() =>
                                setSelected((current) =>
                                  current?.candidat_id === candidat.candidat_id
                                    ? null
                                    : candidat,
                                )
                              }
                            >{tt("Dossier")}<ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${
                                  dossierOpen ? "rotate-180" : ""
                                }`}
                              />
                            </Button>
                          </div>
                        </div>

                        <AnimatePresence initial={false}>
                          {dossierOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: "easeOut" }}
                              className="overflow-hidden border-t border-accent-200 bg-accent-50/40"
                            >
                              <div className="p-4">
                                <CandidateCvPanel
                                  campagneId={campagneId}
                                  candidat={candidat}
                                  onClose={() => setSelected(null)}
                                />
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title={tt("Aucun candidat")}
                  description={tt("Les CV reçus par email apparaîtront ici après la relève.")}
                />
              )}
            </Panel>
          </div>
        )}
      </div>
    </motion.aside>,
    document.body,
  );
}

function DetailTabButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:shadow-focus ${
        active
          ? "border border-accent-400 bg-accent-50 text-ink-900 shadow-flat"
          : "border border-transparent text-ink-600 hover:bg-ink-100 hover:text-ink-900"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}