import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BriefcaseBusiness,
  CalendarDays,
  Inbox,
  ListChecks,
  Loader2,
  Mail,
  MailCheck,
  MessagesSquare,
  Sparkles,
  Users } from
"lucide-react";
import toast from "react-hot-toast";
import {
  cloturerCampagne,
  forcerCheckEmails,
  getCampagne,
  listCandidats,
  scorerCandidat,
  type Campagne,
  type CandidatResume } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Panel";
import { AutomationPanel } from "./AutomationPanel";
import { CampaignMailboxPanel } from "./CampaignMailboxPanel";
import { CandidatesStep } from "./CandidatesStep";
import { EntretienFlowPanel } from "./EntretienFlowPanel";
import { RankingPanel } from "./RankingPanel";
import {
  errorMessage,
  formatDate,
  getCampaignStatusMeta } from
"./recrutementDisplay";

type ProcessTab = "candidats" | "ranking" | "entretiens";
type DetailTab = ProcessTab | "communication";
type CommunicationTab = "automatisations" | "mailbox";

const PROCESS_STEPS: Array<{
  value: ProcessTab;
  label: string;
  hint: string;
  Icon: typeof Users;
}> = [
{
  value: "candidats",
  label: "Candidatures",
  hint: "Réception et scoring des CV",
  Icon: Users
},
{
  value: "ranking",
  label: "Classement",
  hint: "Shortlist et ranking",
  Icon: ListChecks
},
{
  value: "entretiens",
  label: "Entretiens",
  hint: "Convocation, évaluation, décision",
  Icon: CalendarDays
}];


export function CampagneDetail({
  campagneId,
  onClose,
  onChanged




}: {campagneId: string;onClose: () => void;onChanged: () => void | Promise<void>;}) {
  const [campagne, setCampagne] = useState<Campagne | null>(null);
  const [candidats, setCandidats] = useState<CandidatResume[]>([]);
  const [loading, setLoading] = useState(true);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [checkingEmails, setCheckingEmails] = useState(false);
  const [closing, setClosing] = useState(false);
  const [scoringId, setScoringId] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>("candidats");
  const [communicationTab, setCommunicationTab] =
  useState<CommunicationTab>("automatisations");

  const loadCampaign = useCallback(async () => {
    setLoading(true);
    try {
      setCampagne(await getCampagne(campagneId));
    } catch (error) {
      toast.error(errorMessage(error, "Campagne introuvable."));
    } finally {
      setLoading(false);
    }
  }, [campagneId]);

  const loadCandidates = useCallback(async () => {
    setCandidatesLoading(true);
    try {
      setCandidats(await listCandidats(campagneId));
    } catch (error) {
      toast.error(errorMessage(error, "Erreur candidats."));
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

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const checkEmails = async () => {
    setCheckingEmails(true);
    try {
      const response = await forcerCheckEmails(campagneId);
      toast.success(response.message ?? "Relève des emails lancée.");
      window.setTimeout(() => void loadCandidates(), 1500);
    } catch (error) {
      toast.error(errorMessage(error, "Erreur de relève."));
    } finally {
      setCheckingEmails(false);
    }
  };

  const closeCampaign = async () => {
    if (
    !window.confirm(
      "Clôturer cette campagne ? Le polling est arrêté et la boîte mail supprimée."
    ))
    {
      return;
    }
    setClosing(true);
    try {
      await cloturerCampagne(campagneId);
      toast.success("Campagne clôturée.");
      await loadCampaign();
      await onChanged();
    } catch (error) {
      toast.error(errorMessage(error, "Erreur."));
    } finally {
      setClosing(false);
    }
  };

  const score = async (candidatId: string) => {
    setScoringId(candidatId);
    try {
      const response = await scorerCandidat(campagneId, candidatId);
      toast.success(response.message ?? "Scoring lancé.");
      window.setTimeout(() => void loadCandidates(), 1500);
    } catch (error) {
      toast.error(errorMessage(error, "Erreur scoring."));
    } finally {
      setScoringId(null);
    }
  };

  const status = campagne ? getCampaignStatusMeta(campagne.statut) : null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      className="fixed inset-0 z-[100] flex flex-col bg-paper"
      role="dialog"
      aria-modal="true"
      aria-label="Détail de campagne">
      
      <header className="border-b border-ink-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-5 px-4 py-4 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="self-start">
              
              <ArrowLeft className="h-3.5 w-3.5" />
              Campagnes
            </Button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="label-micro">Campagne de recrutement</span>
                {status && <span className={status.className}>{status.label}</span>}
              </div>
              <h2 className="mt-1 truncate font-display text-2xl leading-tight text-ink-900 md:text-3xl">
                {campagne?.titre_poste ?? "Campagne"}
              </h2>
              {campagne &&
              <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-500">
                  {campagne.departement &&
                <span className="inline-flex items-center gap-1.5">
                      <BriefcaseBusiness className="h-3.5 w-3.5" />
                      {campagne.departement}
                    </span>
                }
                  {campagne.email_dedie &&
                <span className="inline-flex items-center gap-1.5 font-medium text-accent-800">
                      <Mail className="h-3.5 w-3.5" />
                      {campagne.email_dedie}
                    </span>
                }
                  {campagne.date_fin &&
                <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Clôture le {formatDate(campagne.date_fin)}
                    </span>
                }
                </div>
              }
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={checkingEmails}
                onClick={() => void checkEmails()}>
                
                {!checkingEmails && <MailCheck className="h-3.5 w-3.5" />}
                Relever les emails
              </Button>
              {campagne && campagne.statut !== "cloturee" &&
              <Button
                variant="danger"
                size="sm"
                loading={closing}
                onClick={() => void closeCampaign()}>
                
                  {!closing && <Ban className="h-3.5 w-3.5" />}
                  Clôturer
                </Button>
              }
            </div>
          </div>

          <nav
            className="flex gap-2 overflow-x-auto pb-1"
            aria-label="Étapes de la campagne">
            
            <ol className="flex flex-1 gap-2">
              {PROCESS_STEPS.map((step, index) => {
                const active = tab === step.value;
                return (
                  <li key={step.value} className="min-w-[210px] flex-1">
                    <button
                      type="button"
                      onClick={() => setTab(step.value)}
                      aria-current={active ? "step" : undefined}
                      className={`flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
                      active ?
                      "border-accent-400 bg-accent-50" :
                      "border-ink-200 bg-white hover:bg-ink-50"}`
                      }>
                      
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                        active ?
                        "bg-accent-400 text-ink-900" :
                        "bg-ink-100 text-ink-600"}`
                        }>
                        
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                          {step.label}
                          {step.value === "candidats" && candidats.length > 0 &&
                          <span className="rounded bg-ink-100 px-1.5 font-mono text-[11px] text-ink-600">
                              {candidats.length}
                            </span>
                          }
                        </span>
                        <span className="block truncate text-xs text-ink-500">
                          {step.hint}
                        </span>
                      </span>
                    </button>
                  </li>);

              })}
            </ol>
            <span className="mx-1 w-px shrink-0 bg-ink-200" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setTab("communication")}
              aria-current={tab === "communication" ? "page" : undefined}
              className={`flex min-w-[190px] shrink-0 items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
              tab === "communication" ?
              "border-accent-400 bg-accent-50" :
              "border-ink-200 bg-white hover:bg-ink-50"}`
              }>
              
              <MessagesSquare className="h-4 w-4 shrink-0 text-accent-700" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">
                  Communication
                </span>
                <span className="block truncate text-xs text-ink-500">
                  Automatisations et boîte mail
                </span>
              </span>
            </button>
          </nav>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1500px] px-4 py-6 lg:px-8">
          {loading && !campagne ?
          <div className="flex items-center justify-center py-24 text-sm text-ink-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-600" />
              Chargement de la campagne…
            </div> :
          !campagne ?
          <EmptyState icon={BriefcaseBusiness} title="Campagne indisponible" /> :
          tab === "candidats" ?
          <CandidatesStep
            campagne={campagne}
            candidats={candidats}
            loading={candidatesLoading}
            scoringId={scoringId}
            onScore={(candidatId) => void score(candidatId)}
            onReload={loadCandidates}
            onNext={() => setTab("ranking")} /> :

          tab === "ranking" ?
          <div className="space-y-5">
              <RankingPanel campagnes={[campagne]} campaignId={campagneId} />
              <div className="flex flex-col gap-3 rounded-lg border border-ink-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-ink-600">
                  Shortlist prête ? Créez la file d’entretiens avec les
                  candidats retenus.
                </p>
                <Button variant="primary" size="sm" onClick={() => setTab("entretiens")}>
                  Passer aux entretiens
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div> :
          tab === "entretiens" ?
          <EntretienFlowPanel campagneId={campagneId} candidats={candidats} /> :

          <div className="space-y-5">
              <div
              className="inline-flex gap-1 rounded-md border border-ink-200 bg-white p-1"
              role="tablist"
              aria-label="Communication candidats">
              
                <CommunicationTabButton
                active={communicationTab === "automatisations"}
                icon={<Sparkles className="h-3.5 w-3.5" />}
                label="Automatisations"
                onClick={() => setCommunicationTab("automatisations")} />
              
                <CommunicationTabButton
                active={communicationTab === "mailbox"}
                icon={<Inbox className="h-3.5 w-3.5" />}
                label="Boîte mail"
                onClick={() => setCommunicationTab("mailbox")} />
              
              </div>
              {communicationTab === "automatisations" ?
            <AutomationPanel campagneId={campagneId} /> :

            <CampaignMailboxPanel campagneId={campagneId} />
            }
            </div>
          }
        </div>
      </div>
    </motion.div>,
    document.body
  );
}

function CommunicationTabButton({
  active,
  icon,
  label,
  onClick





}: {active: boolean;icon: React.ReactNode;label: string;onClick: () => void;}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-2 rounded px-3 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
      active ?
      "bg-accent-50 text-ink-900 ring-1 ring-accent-400" :
      "text-ink-600 hover:bg-ink-50 hover:text-ink-900"}`
      }>
      
      {icon}
      {label}
    </button>);

}