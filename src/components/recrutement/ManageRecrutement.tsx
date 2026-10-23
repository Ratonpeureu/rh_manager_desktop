import React, { useCallback, useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { AnimatePresence } from "framer-motion";
import {
  BriefcaseBusiness,
  Inbox,
  LayoutGrid,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles } from
"lucide-react";
import {
  listCampagnes,
  type Campagne,
  type CampagneStatut } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { Field, Select } from "@/components/ui/Field";
import { AutomationPanel } from "./AutomationPanel";
import { CampaignCard } from "./CampaignCard";
import { CampaignMailboxPanel } from "./CampaignMailboxPanel";
import { CampagneDetail } from "./CampagneDetail";
import { CreateCampaignModal } from "./CreateCampaignModal";
import { errorMessage } from "./recrutementDisplay";

type MainTab = "campagnes" | "automatisations" | "mailbox";

const STATUS_FILTERS: Array<{value: CampagneStatut | "";label: string;}> = [
{ value: "", label: "Toutes" },
{ value: "active", label: "Actives" },
{ value: "en_pause", label: "En pause" },
{ value: "cloturee", label: "Clôturées" },
{ value: "archivee", label: "Archivées" }];


const PROCESS = [
{
  title: "Créer la campagne",
  text: "Poste, critères et boîte mail dédiée."
},
{
  title: "Recevoir et scorer",
  text: "Les CV arrivent par email et sont analysés."
},
{
  title: "Classer",
  text: "Shortlist des meilleurs profils."
},
{
  title: "Entretiens et décision",
  text: "Convocation, évaluation, synthèse IA, décision."
}];


export function ManageRecrutement() {
  const [tab, setTab] = useState<MainTab>("campagnes");
  const [campagnes, setCampagnes] = useState<Campagne[]>([]);
  const [statut, setStatut] = useState<CampagneStatut | "">("");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [workspaceCampaignId, setWorkspaceCampaignId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listCampagnes(statut || undefined);
      setCampagnes(result);
      setWorkspaceCampaignId((current) => {
        if (current && result.some((campagne) => campagne.id === current)) {
          return current;
        }
        return result[0]?.id ?? "";
      });
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de charger les campagnes."));
    } finally {
      setLoading(false);
    }
  }, [statut]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="min-h-screen w-full bg-paper text-ink-900">
      <Toaster position="top-right" />

      <div className="mx-auto max-w-[1400px] px-4 py-8 lg:px-8">
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="label-micro flex items-center gap-2">
              <BriefcaseBusiness className="h-3.5 w-3.5 text-accent-600" />
              Ressources humaines · Recrutement
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[1.05] text-ink-900 md:text-5xl">
              Pilotage des recrutements
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-600">
              De la réception des CV à la décision finale, chaque campagne
              vous guide étape par étape.
            </p>
          </div>
          <Button
            variant="accent"
            onClick={() => setCreateOpen(true)}
            className="shrink-0">
            
            <Plus className="h-4 w-4" />
            Nouvelle campagne
          </Button>
        </header>

        <nav
          className="mt-8 flex gap-1 border-b border-ink-200"
          aria-label="Navigation recrutement">
          
          <MainTabButton
            active={tab === "campagnes"}
            icon={<LayoutGrid className="h-4 w-4" />}
            label="Campagnes"
            onClick={() => setTab("campagnes")} />
          
          <MainTabButton
            active={tab === "automatisations"}
            icon={<Sparkles className="h-4 w-4" />}
            label="Automatisations"
            onClick={() => setTab("automatisations")} />
          
          <MainTabButton
            active={tab === "mailbox"}
            icon={<Inbox className="h-4 w-4" />}
            label="Boîtes mail"
            onClick={() => setTab("mailbox")} />
          
        </nav>

        <div className="pt-6 pb-12">
          {tab === "campagnes" ?
          <div className="space-y-6">
              <ol className="grid gap-px overflow-hidden rounded-lg border border-ink-200 bg-ink-200 sm:grid-cols-2 lg:grid-cols-4">
                {PROCESS.map((step, index) =>
              <li key={step.title} className="flex gap-3 bg-white px-4 py-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-400 font-mono text-[11px] font-bold text-ink-900">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink-900">
                        {step.title}
                      </span>
                      <span className="block text-xs leading-relaxed text-ink-500">
                        {step.text}
                      </span>
                    </span>
                  </li>
              )}
              </ol>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                className="flex flex-wrap gap-1 rounded-md border border-ink-200 bg-white p-1"
                role="tablist"
                aria-label="Filtrer par statut">
                
                  {STATUS_FILTERS.map((filter) => {
                  const active = statut === filter.value;
                  return (
                    <button
                      key={filter.label}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatut(filter.value)}
                      className={`h-8 rounded px-3 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
                      active ?
                      "bg-accent-50 text-ink-900 ring-1 ring-accent-400" :
                      "text-ink-600 hover:bg-ink-50 hover:text-ink-900"}`
                      }>
                      
                        {filter.label}
                      </button>);

                })}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-ink-500">
                    {campagnes.length} campagne{campagnes.length > 1 ? "s" : ""}
                  </span>
                  <Button
                  variant="outline"
                  size="sm"
                  loading={loading}
                  onClick={() => void load()}>
                  
                    {!loading && <RefreshCw className="h-3.5 w-3.5" />}
                    Actualiser
                  </Button>
                </div>
              </div>

              {loading && !campagnes.length ?
            <div className="flex items-center justify-center py-24 text-sm text-ink-500">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-600" />
                  Chargement des campagnes…
                </div> :
            campagnes.length ?
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {campagnes.map((campagne) =>
              <CampaignCard
                key={campagne.id}
                campagne={campagne}
                onOpen={() => setOpenId(campagne.id)} />

              )}
                </div> :

            <Panel>
                  <EmptyState
                icon={BriefcaseBusiness}
                title="Aucune campagne"
                description="Créez une campagne pour commencer à recevoir et suivre des candidatures."
                action={
                <Button variant="accent" onClick={() => setCreateOpen(true)}>
                        <Plus className="h-4 w-4" />
                        Créer une campagne
                      </Button>
                } />
              
                </Panel>
            }
            </div> :

          <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl">
                    {tab === "automatisations" ?
                  "Automatisations de campagne" :
                  "Boîte mail de campagne"}
                  </h2>
                  <p className="mt-1 text-sm text-ink-500">
                    Sélectionnez la campagne à administrer.
                  </p>
                </div>
                <Field label="Campagne" className="w-full sm:w-80">
                  <Select
                  value={workspaceCampaignId}
                  onChange={(event) =>
                  setWorkspaceCampaignId(event.target.value)
                  }>
                  
                    <option value="">Sélectionner une campagne</option>
                    {campagnes.map((campagne) =>
                  <option key={campagne.id} value={campagne.id}>
                        {campagne.titre_poste}
                      </option>
                  )}
                  </Select>
                </Field>
              </div>

              {!workspaceCampaignId ?
            <Panel>
                  <EmptyState
                icon={tab === "automatisations" ? Sparkles : Inbox}
                title="Aucune campagne sélectionnée"
                description="Sélectionnez une campagne pour accéder à sa configuration." />
              
                </Panel> :
            tab === "automatisations" ?
            <AutomationPanel
              key={workspaceCampaignId}
              campagneId={workspaceCampaignId} /> :


            <CampaignMailboxPanel
              key={workspaceCampaignId}
              campagneId={workspaceCampaignId} />

            }
            </div>
          }
        </div>
      </div>

      <AnimatePresence>
        {openId &&
        <CampagneDetail
          key={openId}
          campagneId={openId}
          onClose={() => setOpenId(null)}
          onChanged={load} />

        }
      </AnimatePresence>
      <AnimatePresence>
        {createOpen &&
        <CreateCampaignModal
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            setCreateOpen(false);
            await load();
          }} />

        }
      </AnimatePresence>
    </main>);

}

function MainTabButton({
  active,
  icon,
  label,
  onClick





}: {active: boolean;icon: React.ReactNode;label: string;onClick: () => void;}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`-mb-px inline-flex h-11 items-center gap-2 whitespace-nowrap border-b-2 px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:shadow-focus ${
      active ?
      "border-accent-500 text-ink-900" :
      "border-transparent text-ink-500 hover:text-ink-900"}`
      }>
      
      {icon}
      {label}
    </button>);

}

export default ManageRecrutement;