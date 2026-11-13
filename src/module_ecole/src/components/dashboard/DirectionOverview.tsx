import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRightIcon, GraduationCapIcon, PresentationIcon, ScrollTextIcon, WalletIcon } from "lucide-react";
import { getDashboardDirection } from "../../lib/api_ecole";
import { AsyncBlock } from "../data/AsyncBlock";
import { buttonClasses } from "../ui/Button";
import { formatMoney, formatNumber, formatPct, num, obj } from "../../utils/format";
import { tt } from '@/i18n/translate';

const SURFACE =
  "rounded-[12px] border border-black/[0.06] bg-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.03)] backdrop-blur-xl";
const EASE = [0.23, 1, 0.32, 1] as const;

export function DirectionOverview({ anneeId }: { anneeId: string }) {
  return (
    <AsyncBlock load={() => getDashboardDirection(anneeId)} deps={[anneeId]} rows={4}>
      {(d) => {
        const eff = obj(d.effectifs);
        const fin = obj(d.finance);
        const ped = obj(d.pedagogie);
        const taux = num(fin.taux_recouvrement_pct) ?? 0;
        const retard = num(fin.nb_familles_en_retard) ?? 0;
        const people = [
          { label: tt("Élèves"), value: eff.total_eleves, to: "/app/ecole/eleves", icon: GraduationCapIcon, color: "#0F7B6C" },
          { label: tt("Enseignants"), value: eff.nb_enseignants, to: "/app/ecole/enseignants", icon: PresentationIcon, color: "#8764B8" },
          { label: tt("Bulletins publiés"), value: ped.nb_bulletins_publies, to: "/app/ecole/bulletins", icon: ScrollTextIcon, color: "#E3008C" }
        ];

        return (
          <div className="grid gap-4 lg:grid-cols-3">
            <section className={`${SURFACE} relative overflow-hidden p-6 lg:col-span-2`} aria-labelledby="recouvrement-title">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-[var(--em-accent,#0067C0)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <WalletIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 id="recouvrement-title" className="text-[15px] font-semibold text-[#1A1A1A]">{tt("Recouvrement des frais scolaires")}</h2>
                    <p className="text-[13px] text-[#5D5D5D]">{tt("Part des sommes dues déjà encaissée")}</p>
                  </div>
                </div>
                <Link to="/app/ecole/finance" className={buttonClasses({ variant: "subtle", size: "sm", className: "group shrink-0" })}>{tt("Finance")}<ArrowRightIcon className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
                <p className="ecole_m-display text-[56px] font-semibold leading-none tracking-[-0.03em] text-[var(--em-accent,#0067C0)] tabular-nums">
                  {formatPct(taux)}
                </p>
                <p className="pb-2 text-[13px] text-[#5D5D5D]">
                  {formatMoney(fin.total_encaisse_fcfa)} sur {formatMoney(fin.total_du_fcfa)}
                </p>
              </div>

              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-black/[0.06]" role="progressbar" aria-valuenow={taux} aria-valuemin={0} aria-valuemax={100} aria-label={tt("Taux de recouvrement")}>
                <motion.span
                  className="block h-full rounded-full bg-[var(--em-accent,#0067C0)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(0, Math.min(100, taux))}%` }}
                  transition={{ duration: 0.3, ease: EASE }}
                />
              </div>

              <dl className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-[10px] bg-[#F9F9F9] px-4 py-3">
                  <dt className="text-[12.5px] text-[#5D5D5D]">{tt("Total dû")}</dt>
                  <dd className="mt-0.5 text-[17px] font-semibold tabular-nums text-[#1A1A1A]">{formatMoney(fin.total_du_fcfa)}</dd>
                </div>
                <div className="rounded-[10px] bg-[#0F7B0F]/[0.07] px-4 py-3">
                  <dt className="text-[12.5px] text-[#5D5D5D]">{tt("Encaissé")}</dt>
                  <dd className="mt-0.5 text-[17px] font-semibold tabular-nums text-[var(--em-success,#0F7B0F)]">{formatMoney(fin.total_encaisse_fcfa)}</dd>
                </div>
                <div className={`rounded-[10px] px-4 py-3 ${retard > 0 ? "bg-[#C42B1C]/[0.07]" : "bg-[#F9F9F9]"}`}>
                  <dt className="text-[12.5px] text-[#5D5D5D]">{tt("Familles en retard")}</dt>
                  <dd className={`mt-0.5 text-[17px] font-semibold tabular-nums ${retard > 0 ? "text-[var(--em-danger,#C42B1C)]" : "text-[#1A1A1A]"}`}>
                    {formatNumber(retard)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={`${SURFACE} flex flex-col overflow-hidden p-1.5`} aria-label={tt("Effectifs")}>
              {people.map((p, i) => {
                const Icon = p.icon;
                return (
                  <motion.div
                    key={p.label}
                    className="flex flex-1"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: i * 0.05, ease: EASE }}>
                    <Link
                      to={p.to}
                      className="group flex flex-1 items-center gap-4 rounded-[8px] px-4 py-3.5 outline-none transition-[background-color] duration-150 hover:bg-black/[0.035] focus-visible:ring-2 focus-visible:ring-[var(--em-accent,#0067C0)]">
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-white"
                        style={{ background: p.color, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2), 0 4px 12px ${p.color}33` }}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] text-[#5D5D5D]">{p.label}</span>
                        <span className="ecole_m-display block text-[26px] font-semibold leading-tight tracking-[-0.02em] tabular-nums text-[#1A1A1A]">
                          {formatNumber(p.value)}
                        </span>
                      </span>
                      <ArrowRightIcon
                        className="h-4 w-4 text-[#8A8A8A] transition-[transform,color] duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-[#1A1A1A]"
                        aria-hidden="true"
                      />
                    </Link>
                  </motion.div>
                );
              })}
            </section>
          </div>
        );
      }}
    </AsyncBlock>
  );
}