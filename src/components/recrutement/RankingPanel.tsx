import React, { useCallback, useMemo, useState } from "react";
import { Award, ListOrdered, Loader2, Rocket, Sparkles, Users, Zap } from "lucide-react";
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
  type ShortlistEntry } from
"@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { errorMessage } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

type Mode = "liste" | "shortlist" | "sync" | "async";
type Row = ShortlistEntry | RapportComplet;
type CandidateRow = Row & {name?: string;category?: string;};

const MODES: Array<{
  value: Mode;
  label: string;
  description: string;
  Icon: typeof Users;
}> = [
{ value: "liste", label: tt("Candidats"), description: tt("Tous les profils reçus"), Icon: Users },
{ value: "shortlist", label: tt("Shortlist"), description: tt("Profils au-dessus du seuil"), Icon: Award },
{ value: "sync", label: tt("Classement"), description: tt("Résultat immédiat"), Icon: ListOrdered },
{ value: "async", label: tt("Ranking"), description: tt("Traitement backend"), Icon: Rocket }];


function scoreMeta(score: number) {
  if (score >= 75) {
    return { className: "text-emerald-700", barClassName: "bg-emerald-600" };
  }
  if (score >= 45) {
    return { className: "text-accent-800", barClassName: "bg-accent-500" };
  }
  return { className: "text-rose-700", barClassName: "bg-rose-600" };
}

export function RankingPanel({
  campagnes,
  campaignId



}: {campagnes: Campagne[];campaignId?: string;}) {
  const [selected, setSelected] = useState(campaignId ?? campagnes[0]?.id ?? "");
  const [mode, setMode] = useState<Mode>("liste");
  const [size, setSize] = useState(10);
  const [threshold, setThreshold] = useState(45);
  const [rows, setRows] = useState<Row[]>([]);
  const [resultMode, setResultMode] = useState<Mode | null>(null);
  const [loading, setLoading] = useState(false);
  const [scoringAll, setScoringAll] = useState(false);

  const currentMode = useMemo(
    () => MODES.find((item) => item.value === mode) ?? MODES[0],
    [mode]
  );
  const resultModeMeta = MODES.find((item) => item.value === resultMode);
  const showCampaignSelect = campagnes.length > 1 || !campaignId;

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
      setResultMode(mode);
    } catch (error) {
      toast.error(errorMessage(error, "Erreur de classement."));
      setRows([]);
      setResultMode(null);
    } finally {
      setLoading(false);
    }
  }, [mode, selected, size, threshold]);

  const scoreAll = async () => {
    if (!selected) {
      toast.error(tt("Sélectionnez une campagne."));
      return;
    }
    setScoringAll(true);
    try {
      const result = await scorerTous(selected);
      toast.success(tt("{{lances}} scoring(s) lancé(s) · {{ignores}} ignoré(s)", { lances: result.lances, ignores: result.ignores }));
    } catch (error) {
      toast.error(errorMessage(error, "Erreur de scoring."));
    } finally {
      setScoringAll(false);
    }
  };

  return (
    <section className="space-y-5">
      <Panel
        title={tt("Classer les candidatures")}
        subtitle={tt("Choisissez un mode, ajustez les paramètres puis lancez le calcul.")}
        action={
        <Button
          variant="outline"
          size="sm"
          loading={scoringAll}
          disabled={!selected}
          onClick={() => void scoreAll()}>
          
            {!scoringAll && <Zap className="h-3.5 w-3.5 text-accent-700" />}{tt("Scorer tous")}</Button>
        }>
        
        <div
          className="grid grid-cols-2 gap-2 lg:grid-cols-4"
          role="tablist"
          aria-label={tt("Mode de classement")}>
          
          {MODES.map(({ value, label, description, Icon }) => {
            const active = mode === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(value)}
                className={`flex items-center gap-3 rounded-md border px-3 py-3 text-start transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
                active ?
                "border-accent-500 bg-accent-50" :
                "border-ink-200 bg-white hover:bg-ink-50"}`
                }>
                
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                  active ? "bg-accent-400 text-ink-900" : "bg-ink-100 text-ink-600"}`
                  }>
                  
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink-900">{label}</span>
                  <span className="block truncate text-[11px] text-ink-500">
                    {description}
                  </span>
                </span>
              </button>);

          })}
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4 border-t border-ink-200 pt-5">
          {showCampaignSelect &&
          <Field label={tt("Campagne")} className="min-w-[240px] flex-1">
              <Select value={selected} onChange={(event) => setSelected(event.target.value)}>
                <option value="">{tt("Sélectionner une campagne")}</option>
                {campagnes.map((campagne) =>
              <option key={campagne.id} value={campagne.id}>
                    {campagne.titre_poste}
                  </option>
              )}
              </Select>
            </Field>
          }
          {mode !== "liste" &&
          <>
              <Field label={tt("Nombre de profils")}>
                <Input
                type="number"
                min="1"
                value={size}
                onChange={(event) => setSize(Number(event.target.value) || 10)}
                className="w-28 font-mono font-semibold" />
              
              </Field>
              <Field label={tt("Score minimal")}>
                <Input
                type="number"
                min="0"
                max="100"
                value={threshold}
                onChange={(event) => setThreshold(Number(event.target.value) || 0)}
                className="w-28 font-mono font-semibold" />
              
              </Field>
            </>
          }
          <Button
            variant="accent"
            loading={loading}
            disabled={!selected}
            onClick={() => void run()}
            className={showCampaignSelect ? "" : "ms-auto"}>
            
            {!loading && <Sparkles className="h-4 w-4" />}
            {mode === "liste" ? tt("Afficher les candidats") : tt("Calculer · {{label}}", { label: currentMode.label })}
          </Button>
        </div>
      </Panel>

      {loading ?
      <Panel>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-accent-700" />
            <p className="mt-4 text-sm font-semibold text-ink-800">{tt("Calcul en cours…")}</p>
            <p className="mt-1 text-xs text-ink-500">{tt("Le moteur de classement traite les candidatures.")}</p>
          </div>
        </Panel> :
      rows.length ?
      <Panel
        title={tt("Résultats")}
        subtitle={tt("{{count}} profil(s)", { count: rows.length })}
        action={resultModeMeta ? <span className="tag-accent">{resultModeMeta.label}</span> : undefined}>
        
          <div className="overflow-hidden rounded-lg border border-ink-200">
            <div className="hidden grid-cols-[56px_minmax(0,1fr)_170px_200px] gap-4 border-b border-ink-200 bg-ink-50 px-4 py-2.5 md:grid">
              <span className="label-micro">{tt("Rang")}</span>
              <span className="label-micro">{tt("Candidat")}</span>
              <span className="label-micro">{tt("Score")}</span>
              <span className="label-micro">{tt("Statut")}</span>
            </div>
            <ol>
              {rows.map((rawRow, index) => {
              const row = rawRow as CandidateRow;
              const candidateName =
              row.candidat_name ?? row.name ?? row.candidat_id ?? "Candidat non identifié";
              const score = Number(row.score_global ?? 0);
              const rank = row.rang ?? index + 1;
              const meta = scoreMeta(score);
              return (
                <li
                  key={`${String(row.candidat_id ?? candidateName)}-${index}`}
                  className="grid gap-3 border-b border-ink-150 bg-white px-4 py-3.5 last:border-b-0 md:grid-cols-[56px_minmax(0,1fr)_170px_200px] md:items-center">
                  
                    <span className="flex h-8 w-8 items-center justify-center rounded-md bg-ink-900 font-mono text-xs font-bold text-white">
                      {rank}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-900">{candidateName}</p>
                      {row.category &&
                    <p className="mt-0.5 truncate text-xs text-ink-500">{row.category}</p>
                    }
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`w-10 font-mono text-xl font-bold ${meta.className}`}>
                        {score}
                      </span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                        <div
                        className={`h-full rounded-full ${meta.barClassName}`}
                        style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
                      
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {row.verdict && <span className="tag">{row.verdict}</span>}
                      {row.decision && <span className="tag-success">{row.decision}</span>}
                      {!row.verdict && !row.decision &&
                    <span className="text-xs text-ink-400">—</span>
                    }
                    </div>
                  </li>);

            })}
            </ol>
          </div>
        </Panel> :

      <Panel>
          <EmptyState
          icon={Award}
          title={tt("Aucun résultat à afficher")}
          description={
          resultMode ?
          tt("Aucun profil pour ces paramètres.") :
          tt("Lancez un calcul pour afficher le classement des candidatures.")
          } />
        
        </Panel>
      }
    </section>);

}