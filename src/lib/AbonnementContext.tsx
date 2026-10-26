import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';
import toast from 'react-hot-toast';
import {
  abonnementStatus,
  AbonnementStatus,
  StatutAbo,
  FormuleAbo,
} from '@/lib/api_routes/abonnement_api';
import { TOKEN_EXPIRED_EVENT } from '@/lib/api';
import { useAuth } from './auth';

// ── Types ──────────────────────────────────────────────────────────────
interface AbonnementCtx {
  status: AbonnementStatus | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;

  statutLive: StatutAbo | 'inconnu';
  isTrial: boolean;
  isActif: boolean;
  isExpire: boolean;
  isSuspendu: boolean;
  isIntrouvable: boolean;
  isBloque: boolean;
  hasAcces: boolean;

  formule: FormuleAbo | null;
  trialJoursRestants: number | null;
  joursRestantsAbo: number | null;
  prochainMontantFcfa: number | null;

  nbEmployesActifs: number | null;
  nbEmployesAutorises: number | null;
  nbEmployesRestants: number | null;
  quotaAtteint: boolean;
  quotaProche: boolean;

  showRenewalWarning: boolean;
}

const Ctx = createContext<AbonnementCtx | null>(null);

// ── Constantes ─────────────────────────────────────────────────────────
const REFRESH_INTERVAL_MS = 100 * 60_000;
const MIN_REFRESH_GAP_MS = 200_000; // anti-rafale sur focus répétés
const WARN_DAYS_BEFORE_EXPIRY = 5;

// ── Cache optimiste du dernier statut connu ────────────────────────────
const CACHE_PREFIX = 'rh_abo_status:';
const CACHE_MAX_AGE_MS = 7 * 24 * 3600_000;

function readCache(entrepriseId?: string | null): AbonnementStatus | null {
  if (!entrepriseId) return null;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + entrepriseId);
    if (!raw) return null;
    const { at, status } = JSON.parse(raw) as { at: number; status: AbonnementStatus };
    if (!status || Date.now() - at > CACHE_MAX_AGE_MS) return null;
    return status;
  } catch {
    return null;
  }
}

function writeCache(entrepriseId: string | null | undefined, status: AbonnementStatus) {
  if (!entrepriseId) return;
  try {
    localStorage.setItem(CACHE_PREFIX + entrepriseId, JSON.stringify({ at: Date.now(), status }));
  } catch {
    /* noop */
  }
}

function clearCache() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) localStorage.removeItem(k);
    }
  } catch {
    /* noop */
  }
}

/** On n'utilise le cache comme rendu immédiat que s'il AUTORISE l'accès. S'il dit « bloqué », on revalide d'abord. */
const isUsable = (s: AbonnementStatus | null) => s?.statut === 'trial' || s?.statut === 'actif';

// ── Provider ───────────────────────────────────────────────────────────
export function AbonnementProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, entreprise } = useAuth();
  const entrepriseId = entreprise?.id ?? null;

  const [cached] = useState<AbonnementStatus | null>(() => {
    const c = isAuthenticated ? readCache(entrepriseId) : null;
    return isUsable(c) ? c : null;
  });
  const [status, setStatus] = useState<AbonnementStatus | null>(cached);
  const [loading, setLoading] = useState(isAuthenticated && !cached);
  const [error, setError] = useState<string | null>(null);

  const statusRef = useRef<AbonnementStatus | null>(cached);
  statusRef.current = status;
  const lastStatutRef = useRef<StatutAbo | 'inconnu'>('inconnu');
  const lastFetchTsRef = useRef<number>(0);

  const refresh = useCallback(
    async (force = false) => {
      if (!isAuthenticated) {
        setStatus(null);
        setLoading(false);
        return;
      }
      const now = Date.now();
      if (!force && now - lastFetchTsRef.current < MIN_REFRESH_GAP_MS) return;
      lastFetchTsRef.current = now;
      try {
        setError(null);
        const s = await abonnementStatus();
        setStatus(s);
        writeCache(entrepriseId, s);
      } catch (e: any) {
        setError(e?.message || "Impossible de charger l'abonnement");
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, entrepriseId],
  );

  // Exposé au reste de l'app : toujours forcé (ex. après un paiement).
  const forceRefresh = useCallback(() => refresh(true), [refresh]);

  useEffect(() => {
    if (!isAuthenticated) {
      setStatus(null);
      setError(null);
      setLoading(false);
      lastStatutRef.current = 'inconnu';
      clearCache();
      return;
    }
    // Si on a déjà un statut (cache optimiste), on NE repasse PAS en loading : la revalidation est silencieuse.
    if (!statusRef.current) setLoading(true);
    void refresh(true);
    const t = setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => clearInterval(t);
  }, [isAuthenticated, refresh]);

  // Reset à l'expiration du token
  useEffect(() => {
    const onClear = () => {
      setStatus(null);
      setError(null);
      setLoading(false);
      lastStatutRef.current = 'inconnu';
      clearCache();
    };
    window.addEventListener(TOKEN_EXPIRED_EVENT, onClear);
    return () => window.removeEventListener(TOKEN_EXPIRED_EVENT, onClear);
  }, []);

  // Resync quand l'onglet redevient visible
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && isAuthenticated) void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [isAuthenticated, refresh]);

  // Toasts sur transitions de statut (trial → expire, etc.)
  useEffect(() => {
    if (!status) return;
    const prev = lastStatutRef.current;
    const cur = status.statut;

    if (prev !== 'inconnu' && prev !== cur) {
      if (cur === 'expire') {
        toast.error('Votre abonnement a expiré. Renouvelez pour continuer.', { id: 'abo-expire', duration: 8000 });
      } else if (cur === 'suspendu') {
        toast.error('Votre abonnement est suspendu. Contactez le support.', { id: 'abo-suspendu', duration: 8000 });
      } else if (cur === 'actif' && (prev === 'trial' || prev === 'expire')) {
        toast.success('Abonnement activé ✅', { id: 'abo-actif' });
      }
    }
    lastStatutRef.current = cur;
  }, [status]);

  const value = useMemo<AbonnementCtx>(() => {
    const statutLive: StatutAbo | 'inconnu' = status?.statut ?? 'inconnu';
    const isTrial = statutLive === 'trial';
    const isActif = statutLive === 'actif';
    const isExpire = statutLive === 'expire';
    const isSuspendu = statutLive === 'suspendu';
    const isIntrouvable = statutLive === 'introuvable';
    const hasAcces = isTrial || isActif;
    const isBloque = isExpire || isSuspendu || isIntrouvable;

    const formule = (status?.formule as FormuleAbo) ?? null;
    const trialJoursRestants = status?.trial_jours_restants ?? null;
    const joursRestantsAbo = status?.jours_restants_abo ?? null;

    const nbEmployesActifs = status?.nb_employes_actifs ?? null;
    const nbEmployesAutorises = status?.nb_employes_autorises ?? null;
    const nbEmployesRestants = status?.nb_employes_restants ?? null;
    const quotaAtteint =
      formule === 'par_employe' && nbEmployesRestants !== null && nbEmployesRestants <= 0;
    const quotaProche =
      formule === 'par_employe' &&
      nbEmployesRestants !== null &&
      nbEmployesRestants <= 1 &&
      nbEmployesRestants > 0;

    const showRenewalWarning =
      (isTrial && trialJoursRestants !== null && trialJoursRestants <= WARN_DAYS_BEFORE_EXPIRY) ||
      (isActif && joursRestantsAbo !== null && joursRestantsAbo <= WARN_DAYS_BEFORE_EXPIRY);

    return {
      status,
      loading,
      error,
      refresh: forceRefresh,
      statutLive,
      isTrial,
      isActif,
      isExpire,
      isSuspendu,
      isIntrouvable,
      isBloque,
      hasAcces,
      formule,
      trialJoursRestants,
      joursRestantsAbo,
      prochainMontantFcfa: status?.prochain_montant_estime_fcfa ?? null,
      nbEmployesActifs,
      nbEmployesAutorises,
      nbEmployesRestants,
      quotaAtteint,
      quotaProche,
      showRenewalWarning,
    };
  }, [status, loading, error, forceRefresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ── Hook ───────────────────────────────────────────────────────────────
export function useAbonnement(): AbonnementCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAbonnement must be used within AbonnementProvider');
  return v;
}