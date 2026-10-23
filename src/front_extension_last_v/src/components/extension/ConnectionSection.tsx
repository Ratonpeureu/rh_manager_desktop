import React, { useState } from 'react';
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  Loader2Icon,
  MailCheckIcon,
  PlugIcon,
  SparklesIcon,
  UnplugIcon
} from 'lucide-react';

import type { InstallExtensionResult, MarketplaceExtension } from '../../lib/extensions';

export interface BrandTheme {
  signature: string;
  signatureSoft: string;
  onSignature: string;
}

interface ConnectionSectionProps {
  extensionName: string;
  entry: MarketplaceExtension;
  brand: BrandTheme;
  /** POST /{key}/install — provisioning direct, aucun identifiant saisi. */
  onInstall: () => Promise<InstallExtensionResult>;
  installing: boolean;
  installError: string | null;
  /** POST /{key}/connect — rattachement d'un compte extension déjà existant. */
  onConnect: (payload: { remote_email: string; remote_password: string }) => Promise<void>;
  onDisconnect: () => Promise<void>;
  /** Appelé après une installation ou connexion réussie — focus l'icône de configuration. */
  onConnected: () => void;
  autoFocus?: boolean;
}

export function ConnectionSection({
  extensionName,
  entry,
  brand,
  onInstall,
  installing,
  installError,
  onConnect,
  onDisconnect,
  onConnected,
  autoFocus = false
}: ConnectionSectionProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifiedEmail, setNotifiedEmail] = useState(false);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);

  const connected = entry.installation_status === 'connected';
  const installable = entry.installation_status === 'not_installed';

  async function handleInstall() {
    setError(null);
    setNotifiedEmail(false);
    try {
      const result = await onInstall();
      setNotifiedEmail(result.notified_email);
      onConnected();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Installation impossible.");
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onConnect({ remote_email: email, remote_password: password });
      setPassword('');
      onConnected();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion refusée.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDisconnect() {
    setSubmitting(true);
    setError(null);
    try {
      await onDisconnect();
      setConfirmingDisconnect(false);
      setNotifiedEmail(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Déconnexion impossible.');
    } finally {
      setSubmitting(false);
    }
  }

  const feedback = error ?? installError;

  return (
    <section aria-labelledby="config-connexion" className="border-b border-ash-200/70 px-6 py-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 id="config-connexion" className="font-display text-lg font-semibold text-ash-900">
            Connexion à {extensionName}
          </h3>
          <p className="mt-1 text-sm leading-6 text-ash-600">
            {installable
              ? `rh_manager crée votre compte ${extensionName} et vous envoie les identifiants par email. Aucune inscription manuelle nécessaire.`
              : `Les identifiants sont validés par un login réel côté ${extensionName}, puis chiffrés et stockés par rh_manager.`}
          </p>
        </div>
        <span
          className="shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide"
          style={
            connected
              ? { backgroundColor: brand.signature, color: brand.onSignature }
              : { backgroundColor: brand.signatureSoft, color: brand.signature }
          }>
          {entry.installation_status}
        </span>
      </div>

      <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-ash-100/70 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-ash-500">
            Connexion requise
          </dt>
          <dd className="mt-1 font-medium text-ash-900">
            {entry.requires_connection ? 'Oui' : 'Non'}
          </dd>
        </div>
        <div className="rounded-xl bg-ash-100/70 px-4 py-3">
          <dt className="text-xs font-semibold uppercase tracking-wide text-ash-500">
            Ressources synchronisables
          </dt>
          <dd className="mt-1 font-medium text-ash-900">
            {entry.supported_resources.length > 0
              ? entry.supported_resources.join(', ')
              : 'Aucune'}
          </dd>
        </div>
      </dl>

      {connected ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-ash-900">
            <CheckCircle2Icon
              className="h-4 w-4"
              style={{ color: brand.signature }}
              aria-hidden="true"
            />
            Extension connectée
          </span>
          {confirmingDisconnect ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-ash-300 bg-paper px-4 py-2 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:bg-ash-100 disabled:opacity-60">
                {submitting ? (
                  <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UnplugIcon className="h-4 w-4" aria-hidden="true" />
                )}
                Confirmer la déconnexion
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDisconnect(false)}
                className="rounded-xl px-3 py-2 text-sm font-medium text-ash-600 transition-colors duration-150 ease-out hover:text-ash-900">
                Annuler
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDisconnect(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-ash-300 bg-paper px-4 py-2 text-sm font-semibold text-ash-900 transition-colors duration-150 ease-out hover:bg-ash-100">
              <UnplugIcon className="h-4 w-4" aria-hidden="true" />
              Déconnecter
            </button>
          )}
        </div>
      ) : installable && !showManualForm ? (
        <div className="mt-6 grid gap-4">
          <div>
            <button
              type="button"
              onClick={handleInstall}
              disabled={installing}
              autoFocus={autoFocus}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold outline-none transition-opacity duration-150 ease-out hover:opacity-90 focus-visible:ring-2 disabled:opacity-60"
              style={{ backgroundColor: brand.signature, color: brand.onSignature }}>
              {installing ? (
                <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <SparklesIcon className="h-4 w-4" aria-hidden="true" />
              )}
              {installing ? 'Création du compte…' : `Installer ${extensionName}`}
            </button>
          </div>

          {notifiedEmail && (
            <p
              role="status"
              className="inline-flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium"
              style={{ backgroundColor: brand.signatureSoft, color: brand.signature }}>
              <MailCheckIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Compte créé. Vos identifiants viennent de vous être envoyés par email.
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowManualForm(true)}
            className="justify-self-start text-sm font-medium text-ash-600 underline decoration-ash-300 underline-offset-4 transition-colors duration-150 ease-out hover:text-ash-900">
            J'ai déjà un compte {extensionName} — le relier manuellement
          </button>
        </div>
      ) : (
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-ash-500">
                Email {extensionName}
              </span>
              <input
                type="email"
                required
                autoFocus={autoFocus || showManualForm}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-ash-300 bg-paper px-3.5 py-2.5 text-sm text-ash-900 outline-none transition-colors duration-150 ease-out focus:border-ash-900"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wide text-ash-500">
                Mot de passe
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-ash-300 bg-paper px-3.5 py-2.5 text-sm text-ash-900 outline-none transition-colors duration-150 ease-out focus:border-ash-900"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity duration-150 ease-out hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: brand.signature, color: brand.onSignature }}>
              {submitting ? (
                <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <PlugIcon className="h-4 w-4" aria-hidden="true" />
              )}
              {submitting ? 'Connexion en cours…' : 'Relier le compte'}
            </button>
            {installable && showManualForm && (
              <button
                type="button"
                onClick={() => setShowManualForm(false)}
                className="text-sm font-medium text-ash-600 transition-colors duration-150 ease-out hover:text-ash-900">
                Revenir à l'installation automatique
              </button>
            )}
          </div>
        </form>
      )}

      {feedback && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-ash-100 px-4 py-3 text-sm text-ash-900">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {feedback}
        </p>
      )}
    </section>
  );
}