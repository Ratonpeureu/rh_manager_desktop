import React, { useCallback, useEffect, useState } from "react";
import { DownloadIcon, FileIcon, InboxIcon, Loader2Icon } from "lucide-react";
import {
  DOCUMENTS_PAR_PAGE,
  getDocumentsCategorie,
  telechargerDocument,
  type DocumentCategorie,
} from "@/lib/api/ressources_api";
import { formatDate, formatTaille, messageErreur } from "./utils";
import { tt } from '@/i18n/translate';

export function ListeDocuments({ categorieId }: { categorieId: string }) {
  const [documents, setDocuments] = useState<DocumentCategorie[]>([]);
  const [page, setPage] = useState(1);
  const [encoreDesPages, setEncoreDesPages] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(
    async (numeroPage: number, remplacer: boolean) => {
      setChargement(true);
      setErreur(null);
      try {
        const docs = await getDocumentsCategorie(categorieId, numeroPage);
        setDocuments((prec) => (remplacer ? docs : [...prec, ...docs]));
        setEncoreDesPages(docs.length === DOCUMENTS_PAR_PAGE);
        setPage(numeroPage);
      } catch (e) {
        setErreur(messageErreur(e));
      } finally {
        setChargement(false);
      }
    },
    [categorieId],
  );

  useEffect(() => {
    setDocuments([]);
    charger(1, true);
  }, [charger]);

  if (chargement && documents.length === 0) {
    return (
      <ul className="space-y-3" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <li
            key={i}
            className="h-20 animate-pulse rounded-xl border border-ink-200 bg-ink-50"
          />
        ))}
      </ul>
    );
  }

  if (erreur && documents.length === 0) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
        {erreur}
      </p>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-ink-300 bg-white p-10 text-center">
        <InboxIcon className="mx-auto h-6 w-6 text-ink-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-ink-900">{tt("Aucun document publié dans cette catégorie")}</p>
        <p className="mt-1 text-sm text-ink-500">{tt("Proposez le premier : il sera publié après validation.")}</p>
      </div>
    );
  }

  return (
    <div>
      <ul className="space-y-3">
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="flex items-start gap-4 rounded-xl border border-ink-200 bg-white p-4 transition-colors duration-150 hover:border-ink-300"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-ink-50">
              <FileIcon className="h-4 w-4 text-accent-600" aria-hidden="true" />
            </span>

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold text-ink-900">
                {doc.titre}
              </h3>
              {doc.description && (
                <p className="mt-1 line-clamp-2 text-sm text-ink-600">
                  {doc.description}
                </p>
              )}
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                <span className="font-semibold uppercase">{doc.extension}</span>
                <span>{formatTaille(doc.taille_octets)}</span>
                <span>{formatDate(doc.date)}</span>
                <span>{tt("{{nb_telechargements}} téléchargements", { nb_telechargements: doc.nb_telechargements })}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => telechargerDocument(doc.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-2 text-xs font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            >
              <DownloadIcon className="h-3.5 w-3.5" aria-hidden="true" />{tt("Télécharger")}</button>
          </li>
        ))}
      </ul>

      {encoreDesPages && (
        <button
          type="button"
          onClick={() => charger(page + 1, false)}
          disabled={chargement}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-ink-50 disabled:opacity-60"
        >
          {chargement && (
            <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}{tt("Charger 50 documents de plus")}</button>
      )}

      {erreur && documents.length > 0 && (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}