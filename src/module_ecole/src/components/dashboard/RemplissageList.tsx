import React from "react";
import { motion } from "framer-motion";
import { getTauxRemplissage } from "../../lib/api_ecole";
import { AsyncBlock } from "../data/AsyncBlock";
import { EmptyState } from "../data/States";
import { formatNumber, formatPct, num, str } from "../../utils/format";
import { tt } from '@/i18n/translate';

function barColor(t: number) {
  if (t >= 100) return "var(--em-danger, #C42B1C)";
  if (t >= 85) return "#C19C00";
  return "var(--em-accent, #0067C0)";
}

export function RemplissageList({ anneeId }: { anneeId: string }) {
  return (
    <AsyncBlock
      load={() => getTauxRemplissage(anneeId)}
      deps={[anneeId]}
      empty={<EmptyState compact title={tt("Aucune classe pour cette année")} />}>
      {(rows) => (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r, i) => {
            const t = num(r.taux_remplissage_pct) ?? 0;
            const color = barColor(t);
            return (
              <motion.li
                key={str(r.classe_id) || i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(i, 10) * 0.03, ease: [0.23, 1, 0.32, 1] }}
                className="rounded-[10px] border border-black/[0.05] bg-[#F9F9F9]/80 px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[14px] font-semibold text-[#1A1A1A]">{str(r.classe)}</span>
                  <span className="shrink-0 text-[13px] font-semibold tabular-nums" style={{ color }}>
                    {formatPct(t)}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-black/[0.07]">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{ background: color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, t)}%` }}
                    transition={{ duration: 0.3, delay: Math.min(i, 10) * 0.03, ease: [0.23, 1, 0.32, 1] }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                  <span className="tabular-nums text-[#5D5D5D]">
                    {formatNumber(r.effectif_actuel)} / {formatNumber(r.effectif_max)} élèves
                  </span>
                  <span className="text-[#8A8A8A]">{tt("{{formatNumber}} place(s) restante(s)", { formatNumber: formatNumber(r.places_restantes) })}</span>
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}
    </AsyncBlock>
  );
}