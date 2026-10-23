import React, { useCallback, useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { AnimatePresence, motion } from "framer-motion";
import {
  BriefcaseBusiness,
  Inbox,
  LayoutGrid,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import {
  listCampagnes,
  type Campagne,
  type CampagneStatut,
} from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Panel, EmptyState } from "@/components/ui/Panel";
import { Field, Select } from "@/components/ui/Field";

import { CampaignCard } from "./CampaignCard";
import { CampagneDetail } from "./CampagneDetail";
import { CreateCampaignModal } from "./CreateCampaignModal";
import { AutomationPanel } from "./AutomationPanel";
import { CampaignMailboxPanel } from "./CampaignMailboxPanel";

type MainTab = "campagnes" | "automatisations" | "mailbox";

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
      toast.error(
        error instanceof Error
          ? error.message
          : "Impossible de charger les campagnes.",
      );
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

      <motion.div
        animate={{
          marginRight: openId ? "min(48rem, 100vw)" : 0,
        }}
        transition={{
          type: "tween",
          duration: 0.32,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="mx-auto max-w-[1500px] px-4 py-6 lg:px-8"
      >
        <div className="space-y-6 pb-12">
          <header className="relative overflow-hidden panel animate-slide-up">
            <div
              className="pointer-events-none absolute inset-0 opacity-50"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)",
                backgroundSize: "14px 14px",
              }}
            />
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(245,197,24,0.3) 0%, transparent 70%)",
              }}
            />
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

            <div className="relative px-6 py-6 lg:px-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <div className="label-micro mb-3 flex items-center gap-2">
                    <BriefcaseBusiness className="h-3.5 w-3.5 text-accent-600" />
                    Ressources humaines · Recrutement
                  </div>

                  <h1 className="font-display text-4xl leading-[1.05] text-ink-900 md:text-5xl">
                    Pilotage des{" "}
                    <span className="text-gradient-y">recrutements</span>
                  </h1>

                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-600">
                    Créez vos campagnes, suivez les candidatures et configurez
                    les automatisations ainsi que les échanges candidats.
                  </p>
                </div>

                <Button
                  variant="accent"
                  onClick={() => setCreateOpen(true)}
                  className="shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Nouvelle campagne
                </Button>
              </div>
            </div>

            <nav
              className="relative flex flex-wrap gap-1 border-t border-ink-200 bg-white/60 p-2"
              aria-label="Navigation recrutement"
            >
              <MainTabButton
                active={tab === "campagnes"}
                icon={<LayoutGrid className="h-4 w-4" />}
                label="Campagnes"
                onClick={() => setTab("campagnes")}
              />
              <MainTabButton
                active={tab === "automatisations"}
                icon={<Sparkles className="h-4 w-4" />}
                label="Automatisations"
                onClick={() => setTab("automatisations")}
              />
              <MainTabButton
                active={tab === "mailbox"}
                icon={<Inbox className="h-4 w-4" />}
                label="Boîtes mail"
                onClick={() => setTab("mailbox")}
              />
            </nav>
          </header>

          {tab === "campagnes" && (
            <>
              <Panel
                title="Campagnes de recrutement"
                subtitle={`${campagnes.length} campagne${
                  campagnes.length > 1 ? "s" : ""
                } disponible${campagnes.length > 1 ? "s" : ""}`}
                action={
                  <div className="flex flex-wrap items-end gap-2">
                    <Field label="Statut" className="min-w-[155px]">
                      <Select
                        value={statut}
                        onChange={(event) =>
                          setStatut(
                            event.target.value as CampagneStatut | "",
                          )
                        }
                        className="h-9 text-xs"
                      >
                        <option value="">Tous les statuts</option>
                        <option value="active">Actives</option>
                        <option value="en_pause">En pause</option>
                        <option value="cloturee">Clôturées</option>
                        <option value="archivee">Archivées</option>
                      </Select>
                    </Field>

                    <Button
                      variant="outline"
                      size="sm"
                      loading={loading}
                      onClick={() => void load()}
                    >
                      {!loading && <RefreshCw className="h-3.5 w-3.5" />}
                      Actualiser
                    </Button>
                  </div>
                }
              >
                {loading ? (
                  <div className="flex items-center justify-center py-20 text-sm text-ink-500">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent-600" />
                    Chargement des campagnes…
                  </div>
                ) : campagnes.length ? (
                  <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                    {campagnes.map((campagne) => (
                      <CampaignCard
                        key={campagne.id}
                        campagne={campagne}
                        onOpen={() => setOpenId(campagne.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={BriefcaseBusiness}
                    title="Aucune campagne"
                    description="Créez une campagne pour commencer à recevoir et suivre des candidatures."
                    action={
                      <Button
                        variant="accent"
                        onClick={() => setCreateOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                        Créer une campagne
                      </Button>
                    }
                  />
                )}
              </Panel>
            </>
          )}

          {tab !== "campagnes" && (
            <Panel
              title={
                tab === "automatisations"
                  ? "Automatisations de campagne"
                  : "Boîte mail de campagne"
              }
              subtitle="Sélectionnez la campagne à administrer."
              action={
                <Field label="Campagne" className="min-w-[260px]">
                  <Select
                    value={workspaceCampaignId}
                    onChange={(event) =>
                      setWorkspaceCampaignId(event.target.value)
                    }
                    className="h-9 text-xs"
                  >
                    <option value="">Sélectionner une campagne</option>
                    {campagnes.map((campagne) => (
                      <option key={campagne.id} value={campagne.id}>
                        {campagne.titre_poste}
                      </option>
                    ))}
                  </Select>
                </Field>
              }
            >
              {!workspaceCampaignId ? (
                <EmptyState
                  icon={tab === "automatisations" ? Sparkles : Inbox}
                  title="Aucune campagne sélectionnée"
                  description="Sélectionnez une campagne pour accéder à sa configuration."
                />
              ) : tab === "automatisations" ? (
                <AutomationPanel campagneId={workspaceCampaignId} />
              ) : (
                <CampaignMailboxPanel campagneId={workspaceCampaignId} />
              )}
            </Panel>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {openId && (
          <CampagneDetail
            campagneId={openId}
            onClose={() => setOpenId(null)}
            onChanged={load}
          />
        )}

        {createOpen && (
          <CreateCampaignModal
            onClose={() => setCreateOpen(false)}
            onCreated={async () => {
              setCreateOpen(false);
              await load();
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function MainTabButton({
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
      onClick={onClick}
      className="inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:shadow-focus"
      style={{
        background: active
          ? "linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)"
          : "transparent",
        border: active ? "1px solid #F5C518" : "1px solid transparent",
        color: active ? "#0F0E0A" : "#494638",
        boxShadow: active
          ? "0 2px 8px -2px rgba(245,197,24,0.35)"
          : undefined,
      }}
    >
      {icon}
      {label}
    </button>
  );
}

export default ManageRecrutement;