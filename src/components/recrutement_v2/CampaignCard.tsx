import React from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Mail,
  PauseCircle,
  Radar,
  Users,
} from "lucide-react";

import type { Campagne } from "@/lib/scoring_rank_api";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type StatusMeta = {
  label: string;
  Icon: typeof Radar;
  className: string;
  lineClassName: string;
};

function getStatusMeta(statut: Campagne["statut"]): StatusMeta {
  const statuses: Record<Campagne["statut"], StatusMeta> = {
    active: {
      label: tt("Active"),
      Icon: Radar,
      className: "tag-success",
      lineClassName: "bg-emerald-500",
    },
    en_pause: {
      label: tt("En pause"),
      Icon: PauseCircle,
      className: "tag border-amber-200 bg-amber-50 text-amber-800",
      lineClassName: "bg-amber-500",
    },
    cloturee: {
      label: tt("Clôturée"),
      Icon: CheckCircle2,
      className: "tag",
      lineClassName: "bg-ink-400",
    },
    archivee: {
      label: tt("Archivée"),
      Icon: BriefcaseBusiness,
      className: "tag",
      lineClassName: "bg-ink-300",
    },
  };

  return statuses[statut];
}

function formatDate(value?: string | null) {
  if (!value) return "Sans date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Sans date";

  return date.toLocaleDateString(appLocale(), {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function CampaignCard({
  campagne,
  onOpen,
}: {
  campagne: Campagne;
  onOpen: () => void;
}) {
  const status = getStatusMeta(campagne.statut);
  const skills =
    campagne.criteres_analyse?.competences_requises?.length ?? 0;

  return (
    <Card className="group flex min-h-[315px] flex-col overflow-hidden">
      <div className={`h-1 w-full ${status.lineClassName}`} />

      <CardHeader className="border-b-0 pb-0">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent-300 bg-accent-50 text-accent-700 shadow-flat">
            <status.Icon className="h-5 w-5" strokeWidth={2.25} />
          </div>

          <div className="min-w-0">
            <div className="label-micro">{tt("Campagne")}</div>
            <p className="mt-1 truncate text-xs font-medium text-ink-500">
              {campagne.departement || tt("Équipe RH")}
            </p>
          </div>
        </div>

        <span className={status.className}>{status.label}</span>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col pt-4">
        <CardTitle className="text-2xl leading-[1.05]">
          {campagne.titre_poste}
        </CardTitle>

        <p
          className={`mt-3 line-clamp-2 min-h-[42px] text-sm leading-relaxed ${
            campagne.description
              ? "text-ink-600"
              : "italic text-ink-400"
          }`}
        >
          {campagne.description || tt("Aucune description renseignée.")}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-md border border-ink-200 bg-ink-50 px-3 py-3">
            <div className="label-micro flex items-center gap-1.5">
              <Users className="h-3 w-3" />{tt("Critères")}</div>
            <p className="mt-2 font-mono text-xl font-semibold text-ink-900">
              {skills || "—"}
            </p>
          </div>

          <div className="rounded-md border border-ink-200 bg-ink-50 px-3 py-3">
            <div className="label-micro flex items-center gap-1.5">
              <CalendarDays className="h-3 w-3" />{tt("Clôture")}</div>
            <p className="mt-2 truncate text-sm font-semibold text-ink-900">
              {formatDate(campagne.date_fin)}
            </p>
          </div>
        </div>

        {campagne.email_dedie && (
          <div className="mt-4 flex min-w-0 items-center gap-2 rounded-md border border-accent-200 bg-accent-50 px-3 py-2 text-xs text-accent-800">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-medium">{campagne.email_dedie}</span>
          </div>
        )}
      </CardContent>

      <CardFooter className="mt-auto justify-end">
        <Button variant="accent" className="w-full" onClick={onOpen}>{tt("Ouvrir la campagne")}<ArrowRight className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}