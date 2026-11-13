import React, { useState } from "react";
import { Clock3, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  annulerAutomationLog,
  type AutomationLog } from
"@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { getLogStatusMeta, getRuleTriggerLabel } from "./automationConfig";
import { errorMessage, formatDateTime } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

export function AutomationLogs({
  logs,
  onChanged



}: {logs: AutomationLog[];onChanged: () => void | Promise<void>;}) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const cancel = async (log: AutomationLog) => {
    setCancellingId(log.id);
    try {
      const result = await annulerAutomationLog(log.id);
      toast.success(result.message || tt("Automatisation annulée."));
      await onChanged();
    } catch (error) {
      toast.error(errorMessage(error, "Impossible d’annuler cette automatisation."));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <Panel title={tt("Journal des envois")} subtitle={tt("Historique d’audit renvoyé  pour cette campagne.")}>
      {logs.length ?
      <ol className="overflow-hidden rounded-lg border border-ink-200">
          {logs.map((log) => {
          const status = getLogStatusMeta(log.statut);
          return (
            <li
              key={log.id}
              className="flex flex-col gap-3 border-b border-ink-150 bg-white px-4 py-4 last:border-b-0 sm:flex-row sm:items-center">
              
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink-900">{getRuleTriggerLabel(log.trigger)}</p>
                    <span className={status.className}>{status.label}</span>
                  </div>
                  <dl className="mt-2 grid gap-x-6 gap-y-1 text-xs text-ink-500 sm:grid-cols-3">
                    <div>
                      <dt className="inline">{tt("Créé :")}{" "}</dt>
                      <dd className="inline text-ink-700">{formatDateTime(log.created_at)}</dd>
                    </div>
                    <div>
                      <dt className="inline">{tt("Programmé :")}{" "}</dt>
                      <dd className="inline text-ink-700">{formatDateTime(log.scheduled_at)}</dd>
                    </div>
                    <div>
                      <dt className="inline">{tt("Envoyé :")}{" "}</dt>
                      <dd className="inline text-ink-700">{formatDateTime(log.sent_at)}</dd>
                    </div>
                  </dl>
                  {log.erreur &&
                <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800">
                      {log.erreur}
                    </p>
                }
                </div>
                <Button
                variant="danger"
                size="sm"
                loading={cancellingId === log.id}
                onClick={() => void cancel(log)}
                className="self-start sm:self-center">
                
                  {cancellingId !== log.id && <X className="h-3.5 w-3.5" />}{tt("Annuler")}</Button>
              </li>);

        })}
        </ol> :

      <EmptyState
        icon={Clock3}
        title={tt("Aucune automatisation")}
        description={tt("Aucun journal n’a été renvoyé  pour cette campagne.")} />

      }
    </Panel>);

}