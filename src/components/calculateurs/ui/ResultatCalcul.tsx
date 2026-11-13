import React from "react";
import { motion } from "framer-motion";
import { Info, BookOpen } from "lucide-react";
import type { CalculResultat } from "@/lib/calculator_api";
import {
  estClePrincipale,
  formatValeurParCle,
  humaniserCle } from
"../formatCalcul";
import { tt } from '@/i18n/translate';

/**
 * Rendu générique du JSON renvoyé . Aucune clé n'est supposée :
 * les libellés sont dérivés des clés réellement présentes dans la réponse.
 */

const CLES_A_PART = ["explications", "references"];

function estScalaire(v: unknown): boolean {
  return v === null || ["string", "number", "boolean"].includes(typeof v);
}

function ValeurScalaire({
  cle,
  valeur,
  principal = false




}: {cle: string;valeur: unknown;principal?: boolean;}) {
  if (principal) {
    return (
      <div className="rounded-xl border border-accent-500 bg-white p-5">
        <div className="label-micro">{humaniserCle(cle)}</div>
        <div className="font-display text-3xl tabular-nums leading-tight text-ink-900 md:text-4xl">
          {formatValeurParCle(cle, valeur)}
        </div>
      </div>);

  }
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-ink-100 py-2 last:border-b-0">
      <span className="text-xs text-ink-500">{humaniserCle(cle)}</span>
      <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
        {formatValeurParCle(cle, valeur)}
      </span>
    </div>);

}

function ListeValeurs({ objet }: {objet: Record<string, any>;}) {
  return (
    <div>
      {Object.entries(objet).map(([k, v]) => {
        if (estScalaire(v)) return <ValeurScalaire key={k} cle={k} valeur={v} />;
        return <BlocObjet key={k} cle={k} valeur={v} />;
      })}
    </div>);

}

function BlocObjet({ cle, valeur }: {cle: string;valeur: any;}) {
  if (Array.isArray(valeur)) {
    if (valeur.length === 0) return null;
    if (valeur.every(estScalaire)) {
      return (
        <div className="py-3">
          <div className="label-micro">{humaniserCle(cle)}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {valeur.map((v, i) =>
            <span key={i} className="tag">
                {String(v)}
              </span>
            )}
          </div>
        </div>);

    }
    return (
      <div className="py-3">
        <div className="label-micro">{humaniserCle(cle)}</div>
        <ul className="mt-2 space-y-2">
          {valeur.map((item, i) =>
          <li key={i} className="rounded-lg border border-ink-200 bg-white p-3">
              <ListeValeurs objet={item} />
            </li>
          )}
        </ul>
      </div>);

  }

  return (
    <div className="mt-4 rounded-xl border border-ink-200 bg-ink-50 p-4">
      <div className="label-micro">{humaniserCle(cle)}</div>
      <div className="mt-1">
        <ListeValeurs objet={valeur} />
      </div>
    </div>);

}

function Explications({ items }: {items: any[];}) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <section aria-labelledby="explications-titre" className="mt-8">
      <h3
        id="explications-titre"
        className="inline-flex items-center gap-2 font-display text-lg text-ink-900">
        
        <Info className="h-4 w-4 text-accent-600" aria-hidden="true" />{tt("Détail du calcul")}</h3>
      <ol className="mt-4 space-y-3">
        {items.map((item, i) =>
        <motion.li
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.25,
            delay: Math.min(i, 8) * 0.04,
            ease: [0.23, 1, 0.32, 1]
          }}
          className="panel p-4">
          
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink-200 text-[11px] font-bold tabular-nums text-ink-600">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                {estScalaire(item) ?
              <p className="text-sm text-ink-700">{String(item)}</p> :

              <ListeValeurs objet={item} />
              }
              </div>
            </div>
          </motion.li>
        )}
      </ol>
    </section>);

}

function References({ items }: {items: any[];}) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <section aria-labelledby="references-titre" className="mt-8">
      <h3
        id="references-titre"
        className="inline-flex items-center gap-2 font-display text-lg text-ink-900">
        
        <BookOpen className="h-4 w-4 text-accent-600" aria-hidden="true" />{tt("Références")}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((r, i) =>
        <li key={i} className="text-sm text-ink-600">
            {estScalaire(r) ?
          String(r) :

          <>
                <span className="font-semibold text-ink-800">
                  {r.libelle ?? ""}
                </span>
                {r.libelle && r.source ? " — " : ""}
                {r.source ?? ""}
              </>
          }
          </li>
        )}
      </ul>
    </section>);

}

export function ResultatCalcul({ resultat }: {resultat: CalculResultat;}) {
  const entrees = Object.entries(resultat).filter(
    ([k]) => !CLES_A_PART.includes(k)
  );

  const principales = entrees.filter(
    ([k, v]) => estScalaire(v) && estClePrincipale(k)
  );
  const scalairesSecondaires = entrees.filter(
    ([k, v]) => estScalaire(v) && !estClePrincipale(k)
  );
  const composees = entrees.filter(([, v]) => !estScalaire(v));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}>
      
      {principales.length > 0 &&
      <div className="grid gap-4 sm:grid-cols-2">
          {principales.map(([k, v]) =>
        <ValeurScalaire key={k} cle={k} valeur={v} principal />
        )}
        </div>
      }

      {scalairesSecondaires.length > 0 &&
      <div className="panel mt-4 p-5">
          <ListeValeurs
          objet={Object.fromEntries(scalairesSecondaires)} />
        
        </div>
      }

      {composees.map(([k, v]) =>
      <BlocObjet key={k} cle={k} valeur={v} />
      )}

      {resultat.explications && <Explications items={resultat.explications} />}
      {resultat.references && <References items={resultat.references} />}
    </motion.div>);

}