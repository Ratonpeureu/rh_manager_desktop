import React, { useEffect, useMemo, useState } from 'react'
import {
  Plug,
  RefreshCw,
  Network,
  PlugZap,
  Eye,
  EyeOff,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  PauseCircle,
  PlayCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { LoadingBlock, Spinner } from '@/components/ui/Spinner'
import { PageHeader, EmptyState } from '@/components/Helper'
import {
  listerConnecteursDisponibles,
  listerConnecteurs,
  creerConnecteur,
  relancerSynchroConnecteur,
  supprimerConnecteur,
  patchConnecteur,
  type ConnecteurDisponible,
  type ConnecteurInstalle,
  type EtatConnecteurs,
  testerConnecteur,
} from '@/lib/api/gouvernance_and_bank'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

/* Backend seul :
   - GET    /api/gouvernance/connecteurs/disponibles → providers + champs_requis
   - GET    /api/gouvernance/connecteurs             → installés (+ logo_slug) + nb_noeuds_graphe
   - POST   /api/gouvernance/connecteurs             → création (synchro en tâche de fond)
   - POST   /api/gouvernance/connecteurs/{id}/synchroniser → task_id
   - PATCH  /api/gouvernance/connecteurs/{id}        → statut / fréquence
   - DELETE /api/gouvernance/connecteurs/{id}        → purge nœuds + arêtes

   CORRECTIF LOGOS : le slug Simple Icons est `logo_slug` (renvoyé par
   METADATA_PROVIDERS). `provider` n'est PAS un slug — "microsoft365",
   "google_workspace" et "aws" n'existent pas sur le CDN, d'où les logos cassés. */

const CHAMPS_EN_CLAIR = new Set([
  'domaine',
  'org',
  'region',
  'okta_domain',
  'instance_url',
])

/** Libellés lisibles pour des RH — aucune clé backend n'est renommée. */
const LIBELLES_CHAMPS: Record<string, string> = {
  tenant_id: 'Identifiant de locataire (tenant ID)',
  client_id: "Identifiant de l'application (client ID)",
  client_secret: 'Secret client',
  service_account_json: 'Clé JSON du compte de service',
  admin_impersonation_email: "E-mail de l'administrateur délégué",
  domaine: 'Domaine',
  bot_token: 'Jeton du bot',
  access_token: "Jeton d'accès",
  org: 'Organisation',
  okta_domain: 'Domaine Okta',
  api_token: 'Jeton API',
  access_key_id: "Identifiant de clé d'accès",
  secret_access_key: "Clé d'accès secrète",
  region: 'Région',
  signed_jwt_assertion: 'Assertion JWT signée',
}

/** Fréquences proposées — bornes du backend : 1 à 168 heures. */
const FREQUENCES = [
  { valeur: 1, libelle: 'Toutes les heures' },
  { valeur: 6, libelle: 'Toutes les 6 heures' },
  { valeur: 12, libelle: 'Deux fois par jour' },
  { valeur: 24, libelle: 'Une fois par jour' },
  { valeur: 72, libelle: 'Tous les 3 jours' },
  { valeur: 168, libelle: 'Une fois par semaine' },
]

function estSecret(champ: string): boolean {
  return !CHAMPS_EN_CLAIR.has(champ)
}

function libelleChamp(champ: string): string {
  return LIBELLES_CHAMPS[champ] || champ.replace(/_/g, ' ')
}

function logoProvider(slug: string): string {
  return `https://cdn.simpleicons.org/${encodeURIComponent(slug)}`
}

function dateLisible(iso: string | null): string {
  if (!iso) return 'jamais'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(appLocale(), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ConnecteursSection({
  embedded = false,
}: { embedded?: boolean } = {}) {
  const [disponibles, setDisponibles] = useState<ConnecteurDisponible[]>([])
  const [etat, setEtat] = useState<EtatConnecteurs | null>(null)
  const [loading, setLoading] = useState(true)
  const [selection, setSelection] = useState<ConnecteurDisponible | null>(null)
  const [nomAffichage, setNomAffichage] = useState('')
  const [credentials, setCredentials] = useState<Record<string, string>>({})
  const [afficherSecrets, setAfficherSecrets] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [busy, setBusy] = useState('')
  // nouvel état
  const [test, setTest] = useState<{ ok: boolean; message: string } | null>(null)
  const [testEnCours, setTestEnCours] = useState(false)

  // reset le test quand on change de provider ou de credentials
  useEffect(() => { setTest(null) }, [selection, credentials])

  const testerConnexion = async () => {
    if (!selection || !formulaireComplet) return
    setTestEnCours(true)
    setTest(null)
    try {
      const res = await testerConnecteur({
        provider: selection.provider,
        credentials: Object.fromEntries(
          (selection.champs_requis ?? []).map((k) => [k, credentials[k]]),
        ),
      })
      setTest(res)
      if (res.ok) toast.success(res.message)
      else toast.error(res.message)
    } catch (e: any) {
      setTest({ ok: false, message: e?.message || tt("Erreur de test") })
    } finally {
      setTestEnCours(false)
    }
  }

  const load = async () => {
    setLoading(true)
    try {
      const [dispo, installes] = await Promise.all([
        listerConnecteursDisponibles(),
        listerConnecteurs(),
      ])
      setDisponibles(Array.isArray(dispo) ? dispo : [])
      setEtat(installes ?? null)
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement des connecteurs"))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const ouvrirFormulaire = (c: ConnecteurDisponible) => {
    setSelection(c)
    setNomAffichage(c.nom)
    setCredentials(
      Object.fromEntries((c.champs_requis ?? []).map((k) => [k, ''])),
    )
    setAfficherSecrets(false)
  }

  const fermerFormulaire = () => {
    setSelection(null)
    setNomAffichage('')
    setCredentials({})
    setAfficherSecrets(false)
  }

  const formulaireComplet = useMemo(() => {
    if (!selection) return false
    if (!nomAffichage.trim()) return false
    return (selection.champs_requis ?? []).every((k) =>
      Boolean(credentials[k]?.trim()),
    )
  }, [selection, nomAffichage, credentials])

  const connecter = async () => {
    if (!selection || !formulaireComplet) return
    setEnvoi(true)
    try {
      const res = await creerConnecteur({
        provider: selection.provider,
        nom_affichage: nomAffichage.trim(),
        credentials: Object.fromEntries(
          (selection.champs_requis ?? []).map((k) => [k, credentials[k]]),
        ),
      })
      toast.success(res?.message || tt("Synchronisation lancée"))
      fermerFormulaire()
      load()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de création du connecteur"))
    } finally {
      setEnvoi(false)
    }
  }

  const relancer = async (id: string) => {
    setBusy(id)
    try {
      const res = await relancerSynchroConnecteur(id)
      toast.success(
        res?.task_id
          ? tt("Synchronisation relancée · tâche {{task_id}}", { task_id: res.task_id })
          : tt("Synchronisation relancée"),
      )
      load()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de relance de la synchronisation"))
    } finally {
      setBusy('')
    }
  }

  const changerStatut = async (
    c: ConnecteurInstalle,
    statut: 'actif' | 'suspendu',
  ) => {
    setBusy(c.id)
    try {
      await patchConnecteur(c.id, { statut })
      toast.success(
        statut === 'suspendu'
          ? tt("{{nom_affichage}} mis en pause", { nom_affichage: c.nom_affichage })
          : tt("{{nom_affichage}} réactivé", { nom_affichage: c.nom_affichage }),
      )
      load()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de mise à jour du connecteur"))
    } finally {
      setBusy('')
    }
  }

  const changerFrequence = async (c: ConnecteurInstalle, heures: number) => {
    setBusy(c.id)
    try {
      await patchConnecteur(c.id, { frequence_synchro_heures: heures })
      toast.success(tt("Fréquence de synchronisation mise à jour"))
      load()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de mise à jour de la fréquence"))
    } finally {
      setBusy('')
    }
  }

  const deconnecter = async (c: ConnecteurInstalle) => {
    if (
      !window.confirm(
        tt("Déconnecter {{nom_affichage}} ? Les éléments qu'il a apportés au graphe d'accès seront supprimés.", { nom_affichage: c.nom_affichage }),
      )
    )
      return
    setBusy(c.id)
    try {
      await supprimerConnecteur(c.id)
      toast.success(tt("{{nom_affichage}} déconnecté", { nom_affichage: c.nom_affichage }))
      load()
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de suppression du connecteur"))
    } finally {
      setBusy('')
    }
  }

  const installes = etat?.connecteurs ?? []
  const nbNoeuds = etat?.nb_noeuds_graphe ?? 0
  const dejaInstalles = useMemo(
    () => new Set(installes.map((c) => c.provider)),
    [installes],
  )

  return (
    <div className="space-y-6">
      {!embedded && (
        <PageHeader
          eyebrow={tt("Gouvernance IT · Connecteurs")}
          title={tt("Outils connectés")}
          highlight=""
          subtitle={tt("Connectez vos outils pour alimenter automatiquement le graphe d'accès et le score de risque.")}
          glow="rgba(245,197,24,0.4)"
          icon={Plug}
          actions={
            <Button variant="outline" size="md" onClick={load} disabled={loading}>
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              />{tt("Rafraîchir")}</Button>
          }
        />
      )}

      {loading && !etat ? (
        <LoadingBlock label={tt("Chargement des connecteurs…")} />
      ) : (
        <>
          {/* ── Connecteurs configurés (cards) ───────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <PlugZap className="h-4 w-4 text-ink-700" />
              <span className="label-micro">{tt("Connecteurs configurés ({{length}})", { length: installes.length })}</span>
              <span className="ms-auto label-micro text-ink-500">{tt("Éléments dans le graphe")}{" "}<span className="font-mono text-ink-800">{nbNoeuds}</span>
              </span>
            </div>

            {installes.length === 0 ? (
              <EmptyState
                icon={Plug}
                title={tt("Aucun outil connecté")}
                text={tt("Choisissez un fournisseur ci-dessous pour alimenter le graphe d'accès.")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {installes.map((c) => (
                  <ConnecteurCard
                    key={c.id}
                    c={c}
                    busy={busy === c.id}
                    onSync={() => relancer(c.id)}
                    onStatut={(s) => changerStatut(c, s)}
                    onFrequence={(h) => changerFrequence(c, h)}
                    onDelete={() => deconnecter(c)}
                  />
                ))}
              </div>
            )}

            {installes.length > 0 && nbNoeuds === 0 && (
              <div className="panel mt-3 flex items-start gap-2 p-3">
                <Network className="mt-0.5 h-4 w-4 shrink-0 text-ink-700" />
                <p className="text-xs text-ink-700">{tt("Connecté, mais le graphe est encore vide : la synchronisation initiale n'est pas terminée.")}</p>
              </div>
            )}
          </section>

          {/* ── Formulaire de connexion (généré depuis champs_requis) ─ */}
          {selection && (
            <section className="panel animate-slide-up p-5">
              <div className="flex items-start gap-3">
                <LogoProvider
                  slug={selection.logo_slug}
                  nom={selection.nom}
                  taille="h-10 w-10"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-ink-900">{tt("Connecter {{nom}}", { nom: selection.nom })}</h2>
                  <p className="mt-0.5 text-xs text-ink-500">{tt("Ces informations vous sont fournies par l'administrateur de l'outil. Elles sont chiffrées côté serveur et jamais réaffichées.")}</p>
                </div>
                <Button
                  variant="outline"
                  size="md"
                  onClick={fermerFormulaire}
                  disabled={envoi}
                >
                  <X className="h-3.5 w-3.5" />{tt("Annuler")}</Button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="label-micro" htmlFor="conn-nom">{tt("Nom affiché dans l'application")}</label>
                  <Input
                    id="conn-nom"
                    value={nomAffichage}
                    onChange={(event) => setNomAffichage(event.target.value)}
                    placeholder={selection.nom}
                    disabled={envoi}
                  />
                </div>

                {(selection.champs_requis ?? []).map((champ) => {
                  const secret = estSecret(champ)
                  return (
                    <div key={champ} className="space-y-1.5">
                      <label className="label-micro" htmlFor={`conn-${champ}`}>
                        {libelleChamp(champ)}
                      </label>
                      <Input
                        id={`conn-${champ}`}
                        type={secret && !afficherSecrets ? 'password' : 'text'}
                        autoComplete="off"
                        spellCheck={false}
                        value={credentials[champ] ?? ''}
                        onChange={(event) =>
                          setCredentials((prev) => ({
                            ...prev,
                            [champ]: event.target.value,
                          }))
                        }
                        disabled={envoi}
                      />
                    </div>
                  )
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  size="md"
                  onClick={testerConnexion}
                  disabled={!formulaireComplet || envoi || testEnCours}
                >
                  {testEnCours ? <Spinner /> : <CheckCircle2 className="h-3.5 w-3.5" />}{tt("Tester la connexion")}</Button>

                <Button
                  size="md"
                  onClick={connecter}
                  disabled={!formulaireComplet || envoi || testEnCours}
                >
                  {envoi ? <Spinner /> : <PlugZap className="h-3.5 w-3.5" />}{tt("Connecter et synchroniser")}</Button>

                {(selection.champs_requis ?? []).some(estSecret) && (
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => setAfficherSecrets((v) => !v)}
                    disabled={envoi}
                  >
                    {afficherSecrets ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {afficherSecrets ? tt("Masquer") : tt("Afficher")}
                  </Button>
                )}
              </div>

              {test && (
                <p className={`mt-2 text-xs ${test.ok ? 'text-green-700' : 'text-red-700'}`}>
                  {test.ok ? '✓ ' : '✗ '}{test.message}
                </p>
              )}
            </section>
          )}

          {/* ── Fournisseurs disponibles ────────────────────────────── */}
          <section className="animate-slide-up">
            <div className="mb-3 flex items-center gap-2">
              <span className="label-micro">{tt("Outils que vous pouvez connecter ({{length}})", { length: disponibles.length })}</span>
            </div>

            {disponibles.length === 0 ? (
              <EmptyState
                icon={Plug}
                title={tt("Aucun fournisseur disponible")}
                text={tt("Aucun connecteur dans le registre.")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {disponibles.map((c) => (
                  <ProviderCard
                    key={c.provider}
                    c={c}
                    actif={selection?.provider === c.provider}
                    deja={dejaInstalles.has(c.provider)}
                    onClick={() => ouvrirFormulaire(c)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

/* ─── Sous-composants de présentation ──────────────────────────── */

function LogoProvider({
  slug,
  nom,
  taille = 'h-8 w-8',
}: {
  slug: string
  nom: string
  taille?: string
}) {
  const [erreur, setErreur] = useState(false)
  const initiales = nom.trim().slice(0, 2).toUpperCase()

  useEffect(() => {
    setErreur(false)
  }, [slug])

  if (!slug || erreur) {
    return (
      <span
        aria-hidden="true"
        className={`${taille} inline-flex shrink-0 items-center justify-center rounded-lg bg-ink-900 text-[11px] font-bold text-white`}
      >
        {initiales}
      </span>
    )
  }

  return (
    <img
      src={`https://cdn.simpleicons.org/${encodeURIComponent(slug)}`}
      alt=""
      aria-hidden="true"
      onError={() => setErreur(true)}
      className={`${taille} shrink-0 rounded-lg bg-ink-50 object-contain p-1.5`}
    />
  )
}

function ProviderCard({
  c,
  actif,
  deja,
  onClick,
}: {
  c: ConnecteurDisponible
  actif: boolean
  deja: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={`flex h-full items-start gap-3 rounded-2xl border bg-paper p-4 text-start shadow-raise transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 hover:shadow-raise-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 ${
        actif ? 'border-accent-400' : 'border-ink-200/70'
      }`}
    >
      <LogoProvider slug={c.logo_slug} nom={c.nom} taille="h-10 w-10" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-ink-900">
          {c.nom}
        </span>
        <span className="mt-1 block text-xs text-ink-600">
          {deja ? tt("Déjà connecté — ajouter un autre compte") : tt("Non connecté")}
        </span>
      </span>
    </button>
  )
}

function ConnecteurCard({
  c,
  busy,
  onSync,
  onStatut,
  onFrequence,
  onDelete,
}: {
  c: ConnecteurInstalle
  busy: boolean
  onSync: () => void
  onStatut: (statut: 'actif' | 'suspendu') => void
  onFrequence: (heures: number) => void
  onDelete: () => void
}) {
  const suspendu = c.statut === 'suspendu'

  return (
    <article className="panel flex animate-slide-up flex-col p-4">
      <div className="flex items-start gap-3">
        {/* logo_slug, jamais provider : c'est le correctif du logo cassé */}
        <LogoProvider
          slug={c.logo_slug}
          nom={c.nom_affichage}
          taille="h-10 w-10"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-ink-900">
            {c.nom_affichage}
          </h3>
          <p className="mt-0.5 text-[11px] text-ink-500">{tt("Dernière synchronisation : {{dateLisible}}", { dateLisible: dateLisible(c.derniere_synchro) })}</p>
        </div>
        <StatutBadge statut={c.statut} />
      </div>

      {c.derniere_erreur && (
        <p className="mt-3 break-words rounded-md bg-red-50 p-2 text-xs text-red-700">
          {c.derniere_erreur}
        </p>
      )}

      <div className="mt-3 space-y-1.5">
        <label className="label-micro" htmlFor={`freq-${c.id}`}>{tt("Synchroniser")}</label>
        <Select
          id={`freq-${c.id}`}
          defaultValue=""
          disabled={busy}
          onChange={(event) => {
            const v = event.target.value
            if (v) onFrequence(Number(v))
          }}
        >
          <option value="">{tt("Choisir une fréquence…")}</option>
          {FREQUENCES.map((f) => (
            <option key={f.valeur} value={f.valeur}>
              {f.libelle}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <Button variant="outline" size="md" onClick={onSync} disabled={busy}>
          {busy ? <Spinner /> : <RefreshCw className="h-3.5 w-3.5" />}{tt("Synchroniser")}</Button>
        <Button
          variant="outline"
          size="md"
          onClick={() => onStatut(suspendu ? 'actif' : 'suspendu')}
          disabled={busy}
        >
          {suspendu ? (
            <PlayCircle className="h-3.5 w-3.5" />
          ) : (
            <PauseCircle className="h-3.5 w-3.5" />
          )}
          {suspendu ? tt("Réactiver") : tt("Mettre en pause")}
        </Button>
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="ms-auto inline-flex items-center gap-1 text-[11px] font-semibold text-ink-500 transition-colors duration-150 ease-out hover:text-red-600 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />{tt("Déconnecter")}</button>
      </div>
    </article>
  )
}

function StatutBadge({ statut }: { statut: string }) {
  if (statut === 'erreur') {
    return (
      <span className="tag-danger inline-flex shrink-0 items-center gap-1">
        <AlertTriangle className="h-3 w-3" strokeWidth={2.6} />{tt("En erreur")}</span>
    )
  }
  if (statut === 'actif') {
    return (
      <span className="tag inline-flex shrink-0 items-center gap-1">
        <CheckCircle2 className="h-3 w-3" strokeWidth={2.6} />{tt("Actif")}</span>
    )
  }
  if (statut === 'suspendu') {
    return (
      <span className="tag inline-flex shrink-0 items-center gap-1">
        <PauseCircle className="h-3 w-3" strokeWidth={2.6} />{tt("En pause")}</span>
    )
  }
  return (
    <span className="tag inline-flex shrink-0 items-center gap-1">
      <Clock className="h-3 w-3" strokeWidth={2.6} />{tt("En attente")}</span>
  )
}