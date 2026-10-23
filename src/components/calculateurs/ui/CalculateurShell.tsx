import React from "react";
import { AlertTriangle, Loader2, RotateCcw, Calculator } from "lucide-react";
import type { CalculResultat } from "@/lib/calculator_api";
import { ResultatCalcul } from "./ResultatCalcul";

interface CalculateurShellProps {
  /** Champs du formulaire du calculateur. */
  children: React.ReactNode;
  onSubmit: () => void;
  chargement: boolean;
  erreur: string | null;
  resultat: CalculResultat | null;
  onReset: () => void;
  libelleAction?: string;
  /** Bloque l'envoi tant que les champs requis ne sont pas renseignés. */
  pretAEnvoyer?: boolean;
}

export function CalculateurShell({
  children,
  onSubmit,
  chargement,
  erreur,
  resultat,
  onReset,
  libelleAction = "Calculer",
  pretAEnvoyer = true
}: CalculateurShellProps) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="panel h-fit p-6 lg:sticky lg:top-8">
        
        <div className="space-y-5">{children}</div>

        <div className="mt-7 flex items-center gap-3 border-t border-ink-200 pt-5">
          <button
            type="submit"
            disabled={chargement || !pretAEnvoyer}
            className="btn-outline inline-flex flex-1 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40">
            
            {chargement ?
            <>
                <Loader2
                className="mr-2 h-4 w-4 animate-spin"
                aria-hidden="true" />
              
                Calcul en cours
              </> :

            <>
                <Calculator className="mr-2 h-4 w-4" aria-hidden="true" />
                {libelleAction}
              </>
            }
          </button>
          {resultat &&
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 transition-colors duration-150 hover:text-ink-900">
            
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Effacer
            </button>
          }
        </div>
      </form>

      <div aria-live="polite" className="min-w-0">
        {erreur &&
        <div className="panel flex items-start gap-3 border-l-4 border-l-rose-500 p-6">
            <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
            aria-hidden="true" />
          
            <div>
              <div className="text-sm font-bold text-ink-900">
                Calcul impossible
              </div>
              <p className="text-sm text-ink-600">{erreur}</p>
            </div>
          </div>
        }

        {chargement && !resultat && !erreur &&
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-24 animate-pulse rounded-xl bg-ink-100" />
              <div className="h-24 animate-pulse rounded-xl bg-ink-100" />
            </div>
            <div className="h-40 animate-pulse rounded-xl bg-ink-100" />
          </div>
        }

        {!chargement && !erreur && !resultat &&
        <div className="panel p-10 text-center">
            <Calculator
            className="mx-auto mb-3 h-7 w-7 text-ink-300"
            aria-hidden="true" />
          
            <p className="text-sm text-ink-600">
              Renseignez les champs puis lancez le calcul : les montants, le
              détail et les références.
            </p>
          </div>
        }

        {resultat && !erreur && <ResultatCalcul resultat={resultat} />}
      </div>
    </div>);

}