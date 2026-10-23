import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangleIcon,
  ImageIcon,
  Loader2Icon,
  ScanLineIcon,
  UploadCloudIcon,
} from "lucide-react";
import {
  QUOTA_QUOTIDIEN_SCAN_PUBLIC,
  TAILLE_MAX_OCTETS_PUBLIC,
} from "@/lib/api/facturation_public";
import type { EtatScan } from "./useScanFacture";
import { EASE, formatTaille } from "./utils";

interface ZoneDepotFactureProps {
  etat: EtatScan;
  statut: string | null;
  erreur: string | null;
  onFichier: (file: File) => void;
  onSaisieManuelle: () => void;
  onReessayer: () => void;
}

export function ZoneDepotFacture({
  etat,
  statut,
  erreur,
  onFichier,
  onSaisieManuelle,
  onReessayer,
}: ZoneDepotFactureProps) {
  const [survol, setSurvol] = useState(false);
  const [nomFichier, setNomFichier] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const occupe = etat === "envoi" || etat === "analyse";

  const [focusFichier, setFocusFichier] = useState(false);


  const traiter = (fichiers: FileList | null) => {
    const file = fichiers?.[0];
    if (!file) return;
    setNomFichier(`${file.name} — ${formatTaille(file.size)}`);
    onFichier(file);
  };

  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-6 md:p-8">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!occupe) setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => {
          e.preventDefault();
          setSurvol(false);
          if (!occupe) traiter(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors duration-150 md:p-12 ${
          survol || focusFichier
            ? "border-accent-500 bg-accent-50 ring-2 ring-accent-500/40"
            : "border-ink-300 bg-ink-50"
        }`}
      >
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choisir la photo d'une facture"
          className="sr-only"
          onFocus={() => setFocusFichier(true)}
          onBlur={() => setFocusFichier(false)}
          onChange={(e) => traiter(e.target.files)}
          disabled={occupe}
        />

        {occupe ? (
          <div>
            <motion.span
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-ink-200 bg-white"
            >
              <Loader2Icon
                className="h-5 w-5 animate-spin text-accent-600"
                aria-hidden="true"
              />
            </motion.span>
            <p className="mt-4 text-sm font-semibold text-ink-900">
              {etat === "envoi" ? "Envoi de l'image…" : "Lecture de la facture…"}
            </p>
            <p aria-live="polite" className="mt-1 text-sm text-ink-600">
              {statut ?? "Analyse en cours"}
            </p>
            {nomFichier && (
              <p className="mt-3 text-xs font-medium text-ink-500">{nomFichier}</p>
            )}
          </div>
        ) : (
          <div>
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-ink-200 bg-white">
              <ScanLineIcon
                className="h-5 w-5 text-accent-600"
                aria-hidden="true"
              />
            </span>
            <p className="mt-4 font-display text-xl text-ink-900">
              Déposez la photo de votre facture
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-600">
              JPEG, PNG ou .webp, jusqu'à{" "}
              {formatTaille(TAILLE_MAX_OCTETS_PUBLIC)}.{" "}
              {QUOTA_QUOTIDIEN_SCAN_PUBLIC} factures gratuites par jour, sans
              compte et sans carte bancaire.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => input.current?.click()}
                className="btn-primary inline-flex items-center gap-2"
              >
                <UploadCloudIcon className="h-4 w-4" aria-hidden="true" />
                Choisir une image
              </button>
              <button
                type="button"
                onClick={onSaisieManuelle}
                className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              >
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                Saisir sans photo
              </button>
            </div>
            {nomFichier && (
              <p className="mt-4 text-xs font-medium text-ink-500">{nomFichier}</p>
            )}
          </div>
        )}
      </div>

      {erreur && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <AlertTriangleIcon
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-red-700">{erreur}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onReessayer}
                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                Réessayer avec une autre image
              </button>
              <button
                type="button"
                onClick={onSaisieManuelle}
                className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-800 hover:bg-ink-50"
              >
                Continuer en saisie manuelle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}