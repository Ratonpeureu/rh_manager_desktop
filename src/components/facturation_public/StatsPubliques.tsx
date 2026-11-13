import React, { useEffect, useState } from "react";
import { getStatsPubliques } from "@/lib/api/facturation_public";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/** Chiffre de preuve sociale — valeur fournie par GET /stats, jamais calculée ici. */
export function StatsPubliques() {
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    let annule = false;
    getStatsPubliques()
      .then((s) => {
        if (!annule) setTotal(s.total_factures_scannees);
      })
      .catch(() => {
        if (!annule) setTotal(null);
      });
    return () => {
      annule = true;
    };
  }, []);

  if (total === null) return null;

  return (
    <p className="text-sm text-ink-600">
      <span className="font-semibold text-ink-900">
        {total.toLocaleString(appLocale())}
      </span>{" "}{tt("factures déjà scannées avec cet outil.")}</p>
  );
}