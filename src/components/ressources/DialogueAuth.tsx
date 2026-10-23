import React, { useState } from "react";
import { Loader2Icon, XIcon } from "lucide-react";
import { useAuthRessources } from "./authRessources";
import { messageErreur } from "./utils";

interface Props {
  ouvert: boolean;
  onFermer: () => void;
  onSucces?: () => void;
}

export function DialogueAuth({ ouvert, onFermer, onSucces }: Props) {
  const { connexion, inscription } = useAuthRessources();
  const [mode, setMode] = useState<"connexion" | "inscription">("connexion");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nom, setNom] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  if (!ouvert) return null;

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      if (mode === "connexion") await connexion(email, password);
      else await inscription(email, password, nom);
      onSucces?.();
      onFermer();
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
      aria-label={mode === "connexion" ? "Connexion" : "Créer un compte"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onFermer();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl text-ink-900">
              {mode === "connexion" ? "Se connecter" : "Créer un compte"}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Un compte permet de proposer plusieurs documents (10 par jour).
            </p>
          </div>
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-50 hover:text-ink-700"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={soumettre}>
          {mode === "inscription" && (
            <div>
              <label
                htmlFor="auth-nom"
                className="mb-1 block text-xs font-semibold text-ink-700"
              >
                Nom
              </label>
              <input
                id="auth-nom"
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-semibold text-ink-700"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold text-ink-700"
            >
              Mot de passe
            </label>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-accent-500 focus:outline-none"
            />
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
            {envoi && (
              <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {mode === "connexion" ? "Se connecter" : "Créer mon compte"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setErreur(null);
            setMode(mode === "connexion" ? "inscription" : "connexion");
          }}
          className="mt-4 text-sm font-semibold text-accent-600 hover:text-accent-700"
        >
          {mode === "connexion"
            ? "Pas encore de compte ? Créer un compte"
            : "Déjà un compte ? Se connecter"}
        </button>
      </div>
    </div>
  );
}