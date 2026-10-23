import React from "react";
import { GaugeIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import type { ScanReussi } from "@/lib/api/facturation_public";
import { formatPourcentage, libelleChamp, valeurLisible } from "./utils";

/**
 * Affichage du résultat renvoyé . La forme interne des champs
 * détectés / totaux / classification n'étant pas contractualisée par le
 * router, tout est rendu de façon générique : rien n'est deviné, rien n'est
 * masqué.
 */
export function RapportScan({ resultat }: { resultat: ScanReussi }) {
  const champs = Object.entries(resultat.champs_detectes ?? {});
  const totaux = Object.entries(resultat.totaux_detectes ?? {});
  const classification = Object.entries(resultat.classification_ohada ?? {});
  const avertissements = resultat.avertissements ?? [];

  return (
    <section
      aria-label="Résultat de la lecture automatique"
      className="rounded-2xl border border-ink-200 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <GaugeIcon className="h-4 w-4 text-accent-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-ink-900">
            Lecture automatique
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-accent-50 px-2 py-0.5 text-accent-700">
            Confiance {formatPourcentage(resultat.confiance_globale)}
          </span>
          <span className="rounded-full bg-ink-100 px-2 py-0.5 uppercase tracking-wide text-ink-600">
            {resultat.source}
          </span>
        </div>
      </div>

      <div className="space-y-6 px-5 py-5">
        {champs.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              Champs détectés
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {champs.map(([cle, valeur]) => (
                <div key={cle} className="min-w-0">
                  <dt className="text-xs font-medium text-ink-500">
                    {libelleChamp(cle)}
                  </dt>
                  <dd className="mt-0.5 break-words text-sm font-semibold text-ink-900">
                    {valeurLisible(valeur)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {totaux.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              Totaux lus sur l'image
            </h3>
            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
              {totaux.map(([cle, valeur]) => (
                <div key={cle}>
                  <dt className="text-xs font-medium text-ink-500">
                    {libelleChamp(cle)}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-ink-900">
                    {valeurLisible(valeur)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-ink-500">
              Ces montants sont ceux lus sur la photo. Les totaux du PDF final
              sont recalculés par le serveur à partir des lignes que vous
              validez.
            </p>
          </div>
        )}

        {resultat.lignes_detectees?.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              Lignes détectées ({resultat.lignes_detectees.length})
            </h3>
            <ul className="mt-3 divide-y divide-ink-100 rounded-xl border border-ink-200">
              {resultat.lignes_detectees.map((ligne, i) => (
                <li key={i} className="px-3 py-2">
                  <p className="text-sm font-medium text-ink-900">
                    {valeurLisible(ligne.description)}
                  </p>
                  <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
                    {Object.entries(ligne)
                      .filter(([cle]) => cle !== "description")
                      .map(([cle, valeur]) => (
                        <div key={cle} className="flex items-baseline gap-1">
                          <dt className="text-[11px] text-ink-500">
                            {libelleChamp(cle)} :
                          </dt>
                          <dd className="text-[11px] font-semibold text-ink-700">
                            {valeurLisible(valeur)}
                          </dd>
                        </div>
                      ))}
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        )}

        {classification.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
              Classification OHADA
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {classification.map(([cle, valeur]) => (
                <div key={cle} className="min-w-0">
                  <dt className="text-xs font-medium text-ink-500">
                    {libelleChamp(cle)}
                  </dt>
                  <dd className="mt-0.5 break-words text-sm font-semibold text-ink-900">
                    {valeurLisible(valeur)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {avertissements.length > 0 && (
          <ul className="space-y-2">
            {avertissements.map((a, i) => (
              <li
                key={i}
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2"
              >
                <TriangleAlertIcon
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span className="text-xs text-amber-800">
                  {valeurLisible(a)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <p className="flex items-start gap-2 text-xs text-ink-500">
          <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          L'image n'est pas conservée et le résultat de lecture est purgé
          automatiquement au bout d'une heure.
        </p>
      </div>
    </section>
  );
}