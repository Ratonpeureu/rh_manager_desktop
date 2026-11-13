import React from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon, ShieldAlertIcon, WalletIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getDashboardDirection, listerEleves, listerPaiementsEnAttente } from "../../lib/api_ecole";
import { useLookup } from "../../hooks/useLookup";
import { AsyncBlock } from "../data/AsyncBlock";
import { Badge } from "../ui/Badge";
import { buttonClasses } from "../ui/Button";
import { arr, formatDate, formatMoney, fullName, obj, str, valueLabel } from "../../utils/format";
import { tt } from '@/i18n/translate';

const SURFACE =
  "rounded-[12px] border border-black/[0.06] bg-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.03)] backdrop-blur-xl";

function PanelHeader({ id, title, icon: Icon, color, to, linkLabel }: { id: string; title: string; icon: LucideIcon; color: string; to: string; linkLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px]" style={{ background: `${color}1A`, color }}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 id={id} className="truncate text-[14.5px] font-semibold text-[#1A1A1A]">
          {title}
        </h2>
      </div>
      <Link to={to} className={buttonClasses({ variant: "subtle", size: "sm", className: "group shrink-0" })}>
        {linkLabel}
        <ArrowRightIcon className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

function Initial({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12.5px] font-semibold"
      style={{ background: `${color}14`, color }}
      aria-hidden="true">
      {(name.trim()[0] || "?").toUpperCase()}
    </span>
  );
}

export function AttentionPanel({ anneeId }: { anneeId: string }) {
  const eleves = useLookup(() => listerEleves(), fullName);

  return (
    <div className="flex flex-col gap-4">
      <section className={`${SURFACE} p-5`} aria-labelledby="attente-title">
        <PanelHeader id="attente-title" title={tt("Paiements déclarés à valider")} icon={WalletIcon} color="#1B7F3B" to="/app/ecole/finance?tab=attente" linkLabel="Traiter" />
        <div className="mt-3">
          <AsyncBlock
            load={() => listerPaiementsEnAttente()}
            deps={[]}
            empty={<p className="rounded-[8px] bg-[#F9F9F9] px-3 py-3 text-[13px] text-[#5D5D5D]">{tt("Aucun paiement en attente.")}</p>}>
            {(rows) => (
              <ul className="-mx-2 space-y-0.5">
                {rows.slice(0, 4).map((p) => (
                  <li key={str(p.id)} className="flex items-center gap-3 rounded-[8px] px-2 py-2">
                    <Initial name={str(p.eleve)} color="#1B7F3B" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-[#1A1A1A]">{str(p.eleve)}</span>
                      <span className="block text-[12px] text-[#8A8A8A]">{formatDate(p.date_paiement)}</span>
                    </span>
                    <span className="shrink-0 text-[13.5px] font-semibold tabular-nums text-[#1A1A1A]">{formatMoney(p.montant_fcfa)}</span>
                  </li>
                ))}
                {rows.length > 4 && <li className="px-2 pt-2 text-[12.5px] font-medium text-[var(--em-accent,#0067C0)]">{tt("et {{v}} autre(s)", { v: rows.length - 4 })}</li>}
              </ul>
            )}
          </AsyncBlock>
        </div>
      </section>

      <section className={`${SURFACE} p-5`} aria-labelledby="sanctions-title">
        <PanelHeader id="sanctions-title" title={tt("Sanctions récentes")} icon={ShieldAlertIcon} color="#9A0089" to="/app/ecole/discipline" linkLabel="Discipline" />
        <div className="mt-3">
          <AsyncBlock
            load={async () => arr(obj((await getDashboardDirection(anneeId)).discipline).sanctions_recentes)}
            deps={[anneeId]}
            empty={<p className="rounded-[8px] bg-[#F9F9F9] px-3 py-3 text-[13px] text-[#5D5D5D]">{tt("Aucune sanction récente.")}</p>}>
            {(rows) => (
              <ul className="-mx-2 space-y-0.5">
                {rows.slice(0, 5).map((s, i) => {
                  const name = eleves.get(str(s.eleve_id)) ?? "Élève";
                  return (
                    <li key={i} className="flex items-start gap-3 rounded-[8px] px-2 py-2">
                      <Initial name={name} color="#9A0089" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13.5px] font-medium text-[#1A1A1A]">{name}</span>
                          <Badge tone="danger">{valueLabel(str(s.type))}</Badge>
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] text-[#5D5D5D]">
                          {formatDate(s.date)} · {str(s.motif)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </AsyncBlock>
        </div>
      </section>
    </div>
  );
}