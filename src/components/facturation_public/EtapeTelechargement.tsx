import React from "react";
import { motion } from "framer-motion";
import { CheckCircle2Icon, FileDownIcon, RotateCcwIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { EASE } from "./utils";

interface EtapeTelechargementProps {
  nomFichier: string | null;
  /** URL blob du PDF déjà généré, produite par la page. */
  urlPdf: string | null;
  erreur: string | null;
  onModifier: () => void;
  onNouvelleFacture: () => void;
}

export function EtapeTelechargement({
  nomFichier,
  urlPdf,
  erreur,
  onModifier,
  onNouvelleFacture,
}: EtapeTelechargementProps) {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: EASE }}
      aria-label="Facture générée"
      className="rounded-2xl border border-ink-200 bg-white p-8 text-center md:p-12"
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-ink-200 bg-ink-50">
        <CheckCircle2Icon className="h-5 w-5 text-accent-600" aria-hidden="true" />
      </span>

      <h2 className="mt-4 font-display text-2xl text-ink-900">
        Votre facture PDF est prête
      </h2>

      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-600">
        {nomFichier ? `Fichier : ${nomFichier}.` : "Le fichier est prêt."}{" "}
        Rien n'est enregistré sur nos serveurs : ni l'image, ni les données
        saisies, ni le PDF.
      </p>

      {erreur && (
        <p
          role="alert"
          className="mx-auto mt-5 max-w-lg rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {erreur}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {urlPdf && (
          <a
            href={urlPdf}
            download={nomFichier ?? "facture.pdf"}
            className="btn-primary inline-flex items-center gap-2"
          >
            <FileDownIcon className="h-4 w-4" aria-hidden="true" />
            Télécharger le PDF
          </a>
        )}

        <button
          type="button"
          onClick={onModifier}
          className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          Modifier la facture
        </button>

        <button
          type="button"
          onClick={onNouvelleFacture}
          className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-800 transition-colors duration-150 hover:bg-ink-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
        >
          <RotateCcwIcon className="h-4 w-4" aria-hidden="true" />
          Scanner une autre facture
        </button>
      </div>

      <p className="mt-8 text-sm text-ink-600">
        Besoin de conserver, numéroter et relancer vos factures ?{" "}
        <Link
          to="/inscription"
          className="font-semibold text-accent-600 hover:text-accent-700"
        >
          Créez un compte RH Manager
        </Link>{" "}
        — facturation, paie et RH au même endroit.
      </p>
    </motion.section>
  );
}