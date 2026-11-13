import React, { useCallback, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Layers,
  ListOrdered,
  RefreshCw,
  Rocket,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getRankingSync,
  getShortlist,
  lancerRanking,
  listCandidats,
  pollRecrutementTask,
  scorerTous,
  type Campagne,
  type RapportComplet,
  type ShortlistEntry,
} from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { tt } from '@/i18n/translate';

type Mode = "liste" | "shortlist" | "sync" | "async";
type Row = ShortlistEntry | RapportComplet;

type CandidateRow = Row & {
  name?: string;
  category?: string;
};

const MODES: Array<{
  value: Mode;
  label: string;
  description: string;
  Icon: typeof Users;
}> = [
  {
    value: "liste",
    label: tt("Candidats"),
    description: tt("Tous les profils reçus"),
    Icon: Users,
  },
  {
    value: "shortlist",
    label: tt("Shortlist"),
    description: tt("Profils au-dessus du seuil"),
    Icon: Award,
  },
  {
    value: "sync",
    label: tt("Classement"),
    description: tt("Résultat immédiat"),
    Icon: ListOrdered,
  },
  {
    value: "async",
    label: tt("Ranking"),
    description: tt("Traitement"),
    Icon: Rocket,
  },
];

function scoreMeta(score: number): {
  className: string;
  label: string;
  barClassName: string;
} {
  if (score >= 75) {
    return {
      className: "text-emerald-700",
      label: tt("Très bon profil"),
      barClassName: "bg-emerald-600",
    };
  }

  if (score >= 45) {
    return {
      className: "text-accent-800",
      label: tt("Profil à étudier"),
      barClassName: "bg-accent-500",
    };
  }

  return {
    className: "text-rose-700",
    label: tt("Profil fragile"),
    barClassName: "bg-rose-600",
  };
}

function getCampaignLabel(campagne: Campagne): string {
  return `${campagne.titre_poste} · ${campagne.id}`;
}

export function RankingPanel({
  campagnes,
  campaignId,
}: {
  campagnes: Campagne[];
  campaignId?: string;
}) {
  const [selected, setSelected] = useState(
    campaignId ?? campagnes[0]?.id ?? "",
  );
  const [mode, setMode] = useState<Mode>("liste");
  const [size, setSize] = useState(10);
  const [threshold, setThreshold] = useState(45);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  const selectedCampaign = useMemo(
    () => campagnes.find((campagne) => campagne.id === selected),
    [campagnes, selected],
  );

  const currentMode = useMemo(
    () => MODES.find((item) => item.value === mode) ?? MODES[0],
    [mode],
  );

  const run = useCallback(async () => {
    if (!selected) {
      toast.error(tt("Sélectionnez une campagne."));
      return;
    }

    setLoading(true);

    try {
      if (mode === "liste") {
        setRows((await listCandidats(selected)) as unknown as Row[]);
      }

      if (mode === "shortlist") {
        setRows((await getShortlist(selected, threshold, size)).shortlist);
      }

      if (mode === "sync") {
        const result = await getRankingSync(selected, size, threshold);
        setRows([...(result.shortlist ?? []), ...(result.reserve ?? [])]);
      }

      if (mode === "async") {
        const task = await lancerRanking(selected, size, threshold);
        toast.success(task.message ?? tt("Ranking lancé."));

        const result = (await pollRecrutementTask(task.task_id)) as {
          shortlist?: RapportComplet[];
          reserve?: RapportComplet[];
        };

        setRows([...(result.shortlist ?? []), ...(result.reserve ?? [])]);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Erreur de classement."),
      );
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [mode, selected, size, threshold]);

  const scoreAll = async () => {
    if (!selected) {
      toast.error(tt("Sélectionnez une campagne."));
      return;
    }

    try {
      const result = await scorerTous(selected);
      toast.success(
        tt("{{lances}} scoring(s) lancé(s) · {{ignores}} ignoré(s)", { lances: result.lances, ignores: result.ignores }),
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : tt("Erreur de scoring."),
      );
    }
  };

  return (
    <section className="space-y-5">
      <Panel
        title={
          <div>
            <div className="label-micro flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-accent-700" />{tt("Classement des candidatures")}</div>
            <h2 className="mt-2 text-2xl">
              {selectedCampaign?.titre_poste ?? tt("Choisissez une campagne")}
            </h2>
          </div>
        }
        subtitle={
          selectedCampaign
            ? tt("Campagne active : {{id}}", { id: selectedCampaign.id })
            : tt("Sélectionnez une campagne pour consulter ou classer les candidatures.")
        }
      >
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="tablist"
          aria-label={tt("Mode de classement")}
        >
          {MODES.map(({ value, label, description, Icon }) => {
            const active = mode === value;

            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(value)}
                className={`rounded-md border p-3 text-start transition-all focus-visible:outline-none focus-visible:shadow-focus ${
                  active
                    ? "border-accent-500 bg-accent-50 text-ink-900 shadow-flat"
                    : "border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50"
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-md ${
                    active
                      ? "bg-accent-400 text-ink-900"
                      : "bg-ink-100 text-ink-600"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-3 block text-sm font-semibold">{label}</span>
                <span className="mt-1 block text-[11px] leading-relaxed text-ink-500">
                  {description}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(240px,1fr)_auto_auto_auto] lg:items-end">
          <Field label={tt("Campagne")}>
            <Select
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">{tt("Sélectionner une campagne")}</option>
              {campagnes.map((campagne) => (
                <option key={campagne.id} value={campagne.id}>
                  {getCampaignLabel(campagne)}
                </option>
              ))}
            </Select>
          </Field>

          {mode !== "liste" && (
            <>
              <Field label={tt("Nombre de profils")}>
                <Input
                  type="number"
                  min="1"
                  value={size}
                  onChange={(event) =>
                    setSize(Number(event.target.value) || 10)
                  }
                  className="w-full font-mono font-semibold lg:w-28"
                />
              </Field>

              <Field label={tt("Seuil minimal")}>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={threshold}
                  onChange={(event) =>
                    setThreshold(Number(event.target.value) || 0)
                  }
                  className="w-full font-mono font-semibold lg:w-28"
                />
              </Field>
            </>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              variant="accent"
              loading={loading}
              disabled={!selected}
              onClick={() => void run()}
            >
              {!loading && <Sparkles className="h-4 w-4" />}
              {mode === "liste" ? tt("Afficher") : tt("Calculer")}
            </Button>

            <Button
              variant="outline"
              disabled={!selected}
              onClick={() => void scoreAll()}
            >
              <Zap className="h-4 w-4 text-accent-700" />{tt("Scorer tous")}</Button>
          </div>
        </div>

        {mode !== "liste" && (
          <div className="mt-5 rounded-md border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-600">
            <span className="font-semibold text-ink-900">{currentMode.label} :</span>{" "}{tt("{{description}}. Seuls les paramètres saisis sont transmis pour le calcul.", { description: currentMode.description })}</div>
        )}
      </Panel>

      {loading ? (
        <Panel>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent-200 bg-accent-50 text-accent-700 shadow-flat">
              <RefreshCw className="h-5 w-5 animate-spin" />
            </span>
            <p className="mt-4 text-sm font-semibold text-ink-800">{tt("Calcul en cours…")}</p>
            <p className="mt-1 text-xs text-ink-500">{tt("Le moteur de classement traite les candidatures.")}</p>
          </div>
        </Panel>
      ) : rows.length ? (
        <Panel
          title={tt("Résultats")}
          subtitle={tt("{{count}} profil(s) affiché(s)", { count: rows.length })}
          action={<span className="tag-accent">{currentMode.label}</span>}
        >
          <div className="overflow-hidden rounded-lg border border-ink-200">
            <div className="hidden grid-cols-[64px_minmax(0,1fr)_150px_170px] gap-4 border-b border-ink-200 bg-ink-100/70 px-4 py-3 md:grid">
              <span className="label-micro">{tt("Rang")}</span>
              <span className="label-micro">{tt("Candidat")}</span>
              <span className="label-micro text-end">{tt("Score")}</span>
              <span className="label-micro">{tt("Statut")}</span>
            </div>

            {rows.map((rawRow, index) => {
              const row = rawRow as CandidateRow;
              const candidateName =
                row.candidat_name ??
                row.name ??
                row.candidat_id ??
                "Candidat non identifié";

              const score = Number(row.score_global ?? 0);
              const rank = row.rang ?? index + 1;
              const meta = scoreMeta(score);

              return (
                <article
                  key={`${String(row.candidat_id ?? candidateName)}-${index}`}
                  className="grid gap-3 border-b border-ink-150 bg-white px-4 py-4 transition-colors last:border-b-0 hover:bg-accent-50/40 md:grid-cols-[64px_minmax(0,1fr)_150px_170px] md:items-center"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-ink-200 bg-ink-50 font-mono text-sm font-semibold text-ink-700">
                    {rank}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-ink-900">
                      {candidateName}
                    </h3>
                    {row.category && (
                      <p className="mt-1 truncate text-xs text-ink-500">
                        {row.category}
                      </p>
                    )}
                  </div>

                  <div className="md:text-end">
                    <div className="flex items-baseline gap-2 md:justify-end">
                      <span className={`font-mono text-2xl font-bold ${meta.className}`}>
                        {score}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-500">
                        /100
                      </span>
                    </div>

                    <div className="mt-2 max-w-[150px] md:ms-auto">
                      <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                        <div
                          className={`h-full rounded-full ${meta.barClassName}`}
                          style={{
                            width: `${Math.max(0, Math.min(100, score))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {row.verdict && <span className="tag">{row.verdict}</span>}
                    {row.decision && (
                      <span className="tag-success">{row.decision}</span>
                    )}
                    {!row.verdict && !row.decision && (
                      <span className="text-xs text-ink-400">—</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </Panel>
      ) : (
        <Panel>
          <EmptyState
            icon={Award}
            title={tt("Aucun résultat à afficher")}
            description={tt("Sélectionnez une campagne puis lancez le mode de consultation ou de classement souhaité.")}
          />
        </Panel>
      )}
    </section>
  );
}