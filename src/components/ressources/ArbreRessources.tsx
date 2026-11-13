import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
  FileTextIcon,
  ListCollapseIcon,
  ListTreeIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import type { ArbreNoeud } from "@/lib/api/ressources_api";
import { filtrerArbre, tousLesIds } from "./utils";
import { Link } from "react-router-dom";
import { tt } from '@/i18n/translate';

const EASE = [0.23, 1, 0.32, 1] as const;

interface NoeudProps {
  noeud: ArbreNoeud;
  profondeur: number;
  ouverts: Set<string>;
  forcerOuvert: boolean;
  selectionneId: string | null;
  onToggle: (id: string) => void;
}

function Noeud({
  noeud,
  profondeur,
  ouverts,
  forcerOuvert,
  selectionneId,
  onToggle,
}: NoeudProps) {
  const aDesEnfants = noeud.enfants.length > 0;
  const ouvert = forcerOuvert || ouverts.has(noeud.id);
  const selectionne = selectionneId === noeud.id;

  return (
    <li>
      <div
        className={`group flex items-center gap-1 rounded-lg pe-2 transition-colors duration-150 ${
          selectionne ? "bg-accent-50" : "hover:bg-ink-50"
        }`}
        style={{ paddingLeft: `${profondeur * 16}px` }}
      >
        {aDesEnfants ? (
          <button
            type="button"
            onClick={() => onToggle(noeud.id)}
            aria-expanded={ouvert}
            aria-label={
              ouvert
                ? tt("Replier {{libelle}}", { libelle: noeud.libelle })
                : tt("Déplier {{libelle}}", { libelle: noeud.libelle })
            }
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-400 hover:text-ink-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
          >
            <ChevronRightIcon
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                ouvert ? "rotate-90" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        ) : (
          <span className="h-6 w-6 shrink-0" aria-hidden="true" />
        )}

        <Link
          to={`/ressources/${noeud.code}`}
          aria-current={selectionne ? "page" : undefined}
          className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          {aDesEnfants ? (
            ouvert ? (
              <FolderOpenIcon
                className="h-4 w-4 shrink-0 text-accent-600"
                aria-hidden="true"
              />
            ) : (
              <FolderIcon
                className="h-4 w-4 shrink-0 text-ink-400"
                aria-hidden="true"
              />
            )
          ) : (
            <FileTextIcon
              className="h-4 w-4 shrink-0 text-ink-400"
              aria-hidden="true"
            />
          )}
          <span
            className={`truncate text-sm ${
              selectionne
                ? "font-semibold text-ink-900"
                : "font-medium text-ink-700"
            }`}
          >
            {noeud.libelle}
          </span>
          <span className="ms-auto shrink-0 rounded-full bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold text-ink-500">
            {noeud.nb_documents}
          </span>
        </Link>
      </div>

      {aDesEnfants && (
        <AnimatePresence initial={false}>
          {ouvert && (
            <motion.ul
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="overflow-hidden"
            >
              {noeud.enfants.map((enfant) => (
                <Noeud
                  key={enfant.id}
                  noeud={enfant}
                  profondeur={profondeur + 1}
                  ouverts={ouverts}
                  forcerOuvert={forcerOuvert}
                  selectionneId={selectionneId}
                  onToggle={onToggle}
                />
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      )}
    </li>
  );
}

interface ArbreRessourcesProps {
  arbre: ArbreNoeud[];
  chargement: boolean;
  erreur: string | null;
  selectionneId: string | null;
  ouverts: Set<string>;
  onToggle: (id: string) => void;
  onOuvrirTous: (ids: string[]) => void;
  onToutReplier: () => void;
}

export function ArbreRessources({
  arbre,
  chargement,
  erreur,
  selectionneId,
  ouverts,
  onToggle,
  onOuvrirTous,
  onToutReplier,
}: ArbreRessourcesProps) {
  const [filtre, setFiltre] = useState("");
  const arbreFiltre = useMemo(() => filtrerArbre(arbre, filtre), [arbre, filtre]);

  return (
    <div className="rounded-2xl border border-ink-200 bg-white">
      <div className="border-b border-ink-200 p-3">
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filtre}
            onChange={(e) => setFiltre(e.target.value)}
            placeholder={tt("Filtrer les catégories")}
            aria-label={tt("Filtrer les catégories")}
            className="w-full rounded-lg border border-ink-200 bg-ink-50 py-2 ps-9 pe-8 text-sm text-ink-900 placeholder:text-ink-400 focus:border-accent-500 focus:bg-white focus:outline-none"
          />
          {filtre && (
            <button
              type="button"
              onClick={() => setFiltre("")}
              aria-label={tt("Effacer le filtre")}
              className="absolute end-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-ink-400 hover:text-ink-700"
            >
              <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOuvrirTous(tousLesIds(arbre))}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-900"
          >
            <ListTreeIcon className="h-3.5 w-3.5" aria-hidden="true" />{tt("Tout déplier")}</button>
          <button
            type="button"
            onClick={onToutReplier}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-900"
          >
            <ListCollapseIcon className="h-3.5 w-3.5" aria-hidden="true" />{tt("Tout replier")}</button>
        </div>
      </div>

      <div className="max-h-[calc(100vh-16rem)] overflow-y-auto p-2">
        {chargement && (
          <ul className="space-y-2 p-2" aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="h-6 animate-pulse rounded bg-ink-100" />
            ))}
          </ul>
        )}

        {!chargement && erreur && (
          <p className="p-3 text-sm text-red-600" role="alert">
            {erreur}
          </p>
        )}

        {!chargement && !erreur && arbreFiltre.length === 0 && (
          <p className="p-3 text-sm text-ink-500">{tt("Aucune catégorie trouvée.")}</p>
        )}

        {!chargement && !erreur && arbreFiltre.length > 0 && (
          <ul role="tree" aria-label={tt("Arborescence des ressources")}>
            {arbreFiltre.map((noeud) => (
              <Noeud
                key={noeud.id}
                noeud={noeud}
                profondeur={0}
                ouverts={ouverts}
                forcerOuvert={filtre.trim().length > 0}
                selectionneId={selectionneId}
                onToggle={onToggle}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}