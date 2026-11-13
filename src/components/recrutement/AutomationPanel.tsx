import React, { useCallback, useEffect, useState } from "react";
import { BellRing, Clock3, FileText, Loader2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { listCampagnes, type Campagne } from "@/lib/scoring_rank_api";
import {
  listerAutomationLogs,
  listerAutomationRegles,
  listerAutomationTemplates,
  type AutomationLog,
  type AutomationRegle,
  type AutomationTemplate } from
"@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { AutomationLogs } from "./AutomationLogs";
import { AutomationRules } from "./AutomationRules";
import { AutomationTemplates } from "./AutomationTemplates";
import type { AutomationTab } from "./automationConfig";
import { errorMessage } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

const TABS: Array<{value: AutomationTab;label: string;hint: string;Icon: typeof FileText;}> = [
{ value: "templates", label: tt("Messages"), hint: tt("Modèles d’emails"), Icon: FileText },
{ value: "regles", label: tt("Règles"), hint: tt("Quand envoyer quoi"), Icon: BellRing },
{ value: "journal", label: tt("Journal"), hint: tt("Envois programmés et passés"), Icon: Clock3 }];


export function AutomationPanel({ campagneId }: {campagneId: string;}) {
  const [tab, setTab] = useState<AutomationTab>("templates");
  const [templates, setTemplates] = useState<AutomationTemplate[]>([]);
  const [regles, setRegles] = useState<AutomationRegle[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [campagnes, setCampagnes] = useState<Campagne[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);else
      setLoading(true);
      try {
        const [loadedTemplates, loadedRegles, loadedLogs, loadedCampagnes] = await Promise.all([
        listerAutomationTemplates(),
        listerAutomationRegles(campagneId),
        listerAutomationLogs(campagneId),
        listCampagnes()]
        );
        setTemplates(loadedTemplates);
        setRegles(loadedRegles);
        setLogs(loadedLogs);
        setCampagnes(loadedCampagnes);
      } catch (error) {
        toast.error(errorMessage(error, "Impossible de charger les automatisations."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [campagneId]
  );

  useEffect(() => {
    void load();
  }, [load]);

  const counts: Record<AutomationTab, number> = {
    templates: templates.length,
    regles: regles.length,
    journal: logs.length
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h3 className="font-display text-2xl text-ink-900">{tt("Automatisations")}</h3>
          <p className="mt-1 max-w-xl text-sm text-ink-500">{tt("Créez vos messages, choisissez quand ils partent, suivez les envois. Les règles et envois sont exécutés exclusivement .")}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          loading={refreshing}
          disabled={loading}
          onClick={() => void load(true)}>
          
          {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser")}</Button>
      </div>

      <div className="grid gap-2 sm:grid-cols-3" role="tablist" aria-label={tt("Automatisations recrutement")}>
        {TABS.map(({ value, label, hint, Icon }, index) => {
          const active = tab === value;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(value)}
              className={`flex items-center gap-3 rounded-md border px-3 py-2.5 text-start transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:shadow-focus ${
              active ? "border-accent-400 bg-accent-50" : "border-ink-200 bg-white hover:bg-ink-50"}`
              }>
              
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                active ? "bg-accent-400 text-ink-900" : "bg-ink-100 text-ink-600"}`
                }>
                
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  {index < 2 ? `${index + 1}. ` : ""}
                  {label}
                  <span className="rounded bg-ink-100 px-1.5 font-mono text-[11px] text-ink-600">
                    {counts[value]}
                  </span>
                </span>
                <span className="block truncate text-xs text-ink-500">{hint}</span>
              </span>
            </button>);

        })}
      </div>

      {loading ?
      <Panel>
          <div className="flex items-center justify-center py-16 text-sm text-ink-500">
            <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-700" />{tt("Chargement des automatisations…")}</div>
        </Panel> :
      tab === "templates" ?
      <AutomationTemplates templates={templates} onChanged={() => load(true)} /> :
      tab === "regles" ?
      <AutomationRules
        campagneId={campagneId}
        campagnes={campagnes}
        templates={templates}
        regles={regles}
        onChanged={() => load(true)}
        onGoTemplates={() => setTab("templates")} /> :


      <AutomationLogs logs={logs} onChanged={() => load(true)} />
      }
    </section>);

}