import React from "react";
import { CheckIcon } from "lucide-react";
import { tt } from '@/i18n/translate';

export type EtapeOutil = "depot" | "correction" | "telechargement";

const ETAPES: { cle: EtapeOutil; libelle: string }[] = [
  { cle: "depot", libelle: "Déposer la photo" },
  { cle: "correction", libelle: "Vérifier les données" },
  { cle: "telechargement", libelle: "Télécharger le PDF" },
];

export function IndicateurEtapes({ etape }: { etape: EtapeOutil }) {
  const index = ETAPES.findIndex((e) => e.cle === etape);

  return (
    <nav aria-label={tt("Progression")} className="w-full">
      <ol className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        {ETAPES.map((e, i) => {
          const faite = i < index;
          const courante = i === index;
          return (
            <li key={e.cle} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors duration-150 ${
                  faite
                    ? "border-accent-600 bg-accent-600 text-white"
                    : courante
                      ? "border-accent-600 bg-white text-accent-600"
                      : "border-ink-200 bg-white text-ink-400"
                }`}
              >
                {faite ? <CheckIcon className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span
                aria-current={courante ? "step" : undefined}
                className={`text-sm ${
                  courante
                    ? "font-semibold text-ink-900"
                    : faite
                      ? "font-medium text-ink-700"
                      : "font-medium text-ink-400"
                }`}
              >
                {e.libelle}
              </span>
              {i < ETAPES.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden h-px w-10 bg-ink-200 sm:block"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}