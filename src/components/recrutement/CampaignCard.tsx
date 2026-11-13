import React from "react";
import { ArrowRight, CalendarDays, ListChecks, Mail } from "lucide-react";
import type { Campagne } from "@/lib/scoring_rank_api";
import { formatDate, getCampaignStatusMeta } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

export function CampaignCard({
  campagne,
  onOpen



}: {campagne: Campagne;onOpen: () => void;}) {
  const status = getCampaignStatusMeta(campagne.statut);
  const skills = campagne.criteres_analyse?.competences_requises?.length ?? 0;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="panel group flex h-full w-full flex-col p-5 text-start transition-[border-color,box-shadow] duration-150 ease-out hover:border-accent-400 hover:shadow-raise focus-visible:outline-none focus-visible:shadow-focus">
      
      <div className="flex items-center justify-between gap-3">
        <span className={status.className}>
          <span
            className={`h-1.5 w-1.5 rounded-full ${status.dotClassName}`}
            aria-hidden="true" />
          
          {status.label}
        </span>
        {campagne.departement &&
        <span className="truncate text-xs font-medium text-ink-500">
            {campagne.departement}
          </span>
        }
      </div>

      <h3 className="mt-4 line-clamp-2 font-display text-2xl leading-tight text-ink-900">
        {campagne.titre_poste}
      </h3>
      <p
        className={`mt-2 line-clamp-2 text-sm leading-relaxed ${
        campagne.description ? "text-ink-600" : "italic text-ink-400"}`
        }>
        
        {campagne.description || tt("Aucune description renseignée.")}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ink-200 pt-4">
        <div className="min-w-0">
          <dt className="label-micro flex items-center gap-1.5">
            <CalendarDays className="h-3 w-3" />{tt("Clôture")}</dt>
          <dd className="mt-1 truncate text-sm font-semibold text-ink-900">
            {formatDate(campagne.date_fin, "Sans date")}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="label-micro flex items-center gap-1.5">
            <ListChecks className="h-3 w-3" />{tt("Compétences")}</dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-ink-900">
            {skills || "—"}
          </dd>
        </div>
      </dl>

      {campagne.email_dedie &&
      <p className="mt-4 flex min-w-0 items-center gap-2 text-xs text-accent-800">
          <Mail className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium">{campagne.email_dedie}</span>
        </p>
      }

      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-ink-900">{tt("Ouvrir la campagne")}<ArrowRight className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
      </span>
    </button>);

}