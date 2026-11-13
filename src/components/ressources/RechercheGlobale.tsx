import React, { useEffect, useState } from "react";
import { DownloadIcon, Loader2Icon, SearchIcon } from "lucide-react";
import {
  rechercherRessources,
  telechargerDocument,
  type DocumentRecherche,
} from "@/lib/api/ressources_api";
import { messageErreur } from "./utils";
import { tt } from '@/i18n/translate';

interface Props {
  onOuvrirCategorie: (categorieId: string) => void;
}

export function RechercheGlobale({ onOuvrirCategorie }: Props) {
  const [q, setQ] = useState("");
  const [resultats, setResultats] = useState<DocumentRecherche[] | null>(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    const terme = q.trim();
    if (terme.length < 2) {
      setResultats(null);
      setErreur(null);
      return;
    }
    let annule = false;
    setChargement(true);
    const t = window.setTimeout(async () => {
      try {
        const docs = await rechercherRessources(terme);
        if (!annule) {
          setResultats(docs);
          setErreur(null);
        }
      } catch (e) {
        if (!annule) setErreur(messageErreur(e));
      } finally {
        if (!annule) setChargement(false);
      }
    }, 300);
    return () => {
      annule = true;
      window.clearTimeout(t);
    };
  }, [q]);

  return (
    <div className="relative">
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tt("Rechercher un document par titre")}
          aria-label={tt("Rechercher un document")}
          className="w-full rounded-xl border border-ink-200 bg-white py-3 ps-10 pe-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-accent-500 focus:outline-none"
        />
        {chargement && (
          <Loader2Icon
            className="absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-400"
            aria-hidden="true"
          />
        )}
      </div>

      {erreur && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {erreur}
        </p>
      )}

      {resultats !== null && (
        <div className="mt-3 rounded-xl border border-ink-200 bg-white">
          {resultats.length === 0 ? (
            <p className="p-4 text-sm text-ink-500">{tt("Aucun document publié ne correspond à « {{trim}} ».", { trim: q.trim() })}</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {resultats.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center gap-3 px-4 py-3"
                >
                  <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase text-ink-600">
                    {doc.extension}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOuvrirCategorie(doc.categorie_id)}
                    className="min-w-0 flex-1 truncate text-start text-sm font-medium text-ink-900 hover:text-accent-600"
                  >
                    {doc.titre}
                  </button>
                  <button
                    type="button"
                    onClick={() => telechargerDocument(doc.id)}
                    aria-label={tt("Télécharger {{titre}}", { titre: doc.titre })}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-200 text-ink-700 hover:bg-ink-50"
                  >
                    <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}