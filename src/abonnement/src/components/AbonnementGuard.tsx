import { useEffect } from 'react';
import { useLocation, useNavigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAbonnement } from '@/lib/AbonnementContext';
import { tt } from '@/i18n/translate';

// Routes accessibles même si l'abonnement est bloqué (expiré / suspendu / introuvable)
const ALLOWED_WHEN_BLOCKED = [
  '/app/abonnement',
  '/app/abonnement/upgrade',
  '/app/abonnement/virement',
  '/app/abonnement/paypal/succes',
  '/app/abonnement/paypal/annule',
  '/app/abonnement/expire',
  '/app/parametres',
];

export function AbonnementGuard() {
  const { loading, status, isBloque, statutLive, error } = useAbonnement();
  const navigate = useNavigate();
  const location = useLocation();

  const isOnAllowed = ALLOWED_WHEN_BLOCKED.some((p) =>
    location.pathname.startsWith(p),
  );

  useEffect(() => {
    if (loading && !status) return;
    if (isBloque && !isOnAllowed) {
      navigate('/app/abonnement/expire', {
        replace: true,
        state: {
          from: location.pathname,
          statut: statutLive,
        },
      });
    }
  }, [loading, status, isBloque, statutLive, isOnAllowed, location.pathname, navigate]);

  // Premier chargement — pas encore de statut connu
  if (loading && !status) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="flex flex-col items-center gap-3 text-ink-500">
          <Loader2 className="w-7 h-7 animate-spin-slow text-accent-600" />
          <p className="text-sm font-semibold">{tt("Vérification de votre abonnement…")}</p>
        </div>
      </div>
    );
  }

  // Erreur réseau au tout premier chargement (pas de status du tout)
  if (error && !status) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="flex flex-col items-center gap-3 text-ink-500 max-w-md text-center">
          <p className="text-sm font-semibold text-red-600">{tt("Impossible de vérifier votre abonnement")}</p>
          <p className="text-xs text-ink-500">{error}</p>
        </div>
      </div>
    );
  }

  // Ne pas monter les pages produit tant que l'abonnement bloque l'accès
  if (!loading && status && isBloque && !isOnAllowed) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="flex flex-col items-center gap-3 text-ink-500">
          <Loader2 className="w-7 h-7 animate-spin-slow text-accent-600" />
          <p className="text-sm font-semibold">{tt("Redirection…")}</p>
        </div>
      </div>
    );
  }

  return <Outlet />;
}