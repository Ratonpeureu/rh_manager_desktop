import React, { useRef, useState } from "react";
import { CheckCircle2Icon, Loader2Icon, UploadCloudIcon, XIcon } from "lucide-react";
import { proposerDocument } from "@/lib/api/ressources_api";
import { useAuthRessources } from "./authRessources";
import {
  EXTENSIONS_ACCEPTEES,
  TAILLE_MAX_OCTETS,
  formatTaille,
  messageErreur,
} from "./utils";

interface Props {
  ouvert: boolean;
  onFermer: () => void;
  categorieId: string;
  categorieLibelle: string;
  typesSuggeres: string[] | null;
  onDemanderConnexion: () => void;
}

export function DialogueProposer({
  ouvert,
  onFermer,
  categorieId,
  categorieLibelle,
  typesSuggeres,
  onDemanderConnexion,
}: Props) {
  const { connecte } = useAuthRessources();
  const inputFichier = useRef<HTMLInputElement>(null);

  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  if (!ouvert) return null;

  const reinitialiser = () => {
    setTitre("");
    setDescription("");
    setEmail("");
    setFichier(null);
    setErreur(null);
    setSucces(null);
  };

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);

    if (!fichier) {
      setErreur("Sélectionnez un fichier.");
      return;
    }
    if (fichier.size > TAILLE_MAX_OCTETS) {
      setErreur(
        `Fichier trop volumineux (${formatTaille(fichier.size)}, maximum 5 Mo). ` +
          "Pour un document plus lourd, envoyez-le à support@rh_manager.site.",
      );
      return;
    }
    if (!connecte && !email.trim()) {
      setErreur(
        "Un email est requis pour un dépôt sans compte, afin de vous notifier de la validation.",
      );
      return;
    }

    setEnvoi(true);
    try {
      const r = await proposerDocument({
        categorie_id: categorieId,
        titre: titre.trim(),
        description: description.trim() || null,
        email: connecte ? null : email.trim(),
        fichier,
      });
      setSucces(r.status);
      setTitre("");
      setDescription("");
      setFichier(null);
      if (inputFichier.current) inputFichier.current.value = "";
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Proposer un document"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFermer();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-ink-200 bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl text-ink-900">
              Proposer un document
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Catégorie : <span className="font-semibold">{categorieLibelle}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              reinitialiser();
              onFermer();
            }}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-700"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {typesSuggeres && typesSuggeres.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
              Types attendus
            </div>
            <div className="flex flex-wrap gap-1.5">
              {typesSuggeres.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTitre(t)}
                  className="rounded-full border border-ink-200 px-2 py-0.5 text-xs text-ink-600 hover:border-accent-500 hover:text-accent-700"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        {succes ? (
          <div className="mt-6 rounded-xl border border-accent-200 bg-accent-50 p-4">
            <CheckCircle2Icon
              className="h-5 w-5 text-accent-600"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-semibold text-ink-900">{succes}</p>
            <button
              type="button"
              onClick={() => setSucces(null)}
              className="mt-3 text-sm font-semibold text-accent-700 hover:text-accent-600"
            >
              Proposer un autre document
            </button>
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={soumettre}>
            <div>
              <label
                htmlFor="prop-titre"
                className="mb-1 block text-xs font-semibold text-ink-700"
              >
                Titre
              </label>
              <input
                id="prop-titre"
                type="text"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prop-description"
                className="mb-1 block text-xs font-semibold text-ink-700"
              >
                Description <span className="font-normal text-ink-400">(optionnel)</span>
              </label>
              <textarea
                id="prop-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full resize-y rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
              />
            </div>

            {!connecte && (
              <div>
                <label
                  htmlFor="prop-email"
                  className="mb-1 block text-xs font-semibold text-ink-700"
                >
                  Email
                </label>
                <input
                  id="prop-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-ink-500">
                  Un seul dépôt sans compte est autorisé.{" "}
                  <button
                    type="button"
                    onClick={onDemanderConnexion}
                    className="font-semibold text-accent-600 hover:text-accent-700"
                  >
                    Créer un compte
                  </button>
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="prop-fichier"
                className="mb-1 block text-xs font-semibold text-ink-700"
              >
                Fichier
              </label>
              <input
                id="prop-fichier"
                ref={inputFichier}
                type="file"
                required
                accept={EXTENSIONS_ACCEPTEES.join(",")}
                onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-ink-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink-700 focus:border-accent-500 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-ink-500">
                PDF, Word, Excel, PowerPoint, OpenDocument — 5 Mo maximum.
                {fichier && ` Sélectionné : ${formatTaille(fichier.size)}.`}
              </p>
            </div>

            {erreur && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                role="alert"
              >
                {erreur}
              </p>
            )}

            <button
              type="submit"
              disabled={envoi}
              className="btn-primary inline-flex w-full items-center justify-center gap-2 disabled:opacity-60"
            >
              {envoi ? (
                <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloudIcon className="h-4 w-4" aria-hidden="true" />
              )}
              Envoyer la proposition
            </button>
            <p className="text-center text-xs text-ink-500">
              Le document est publié après validation par un administrateur.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}