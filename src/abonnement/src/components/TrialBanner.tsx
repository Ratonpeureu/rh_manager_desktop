import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Clock, ArrowRight, AlertTriangle, X, AlertOctagon } from 'lucide-react';
import { useAbonnement } from '@/lib/AbonnementContext';
import { formatDateFR } from '@/lib/utils';

const DISMISS_KEY = 'rh_trial_banner_dismissed_v1';

export function TrialBanner() {
  const { status, loading, isTrial, isActif, isBloque } = useAbonnement();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(sessionStorage.getItem(DISMISS_KEY) === '1');
  }, []);

  if (loading || !status) return null;

  const enEssai = isTrial || status.statut === 'trial';

  // Essai expiré / abo requis — bandeau rouge (toujours visible, non masquable)
  if (isBloque) {
    const fromTrial =
      !status.date_prochaine_echeance &&
      (status.statut === 'expire' || status.statut === 'introuvable');

    return (
      <div className="relative overflow-hidden border-b border-red-300 animate-slide-down bg-red-50">
        <div className="relative max-w-[1500px] mx-auto px-4 lg:px-8 py-2.5 flex items-center gap-3">
          <div className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-red-600 text-white shadow-flat">
            <AlertOctagon className="w-4 h-4" strokeWidth={2.4} />
          </div>
          <p className="flex-1 min-w-0 text-[13px] font-semibold text-red-900 leading-tight">
            {fromTrial
              ? 'Votre essai gratuit est terminé.'
              : 'Votre abonnement a expiré.'}
            <span className="text-red-700 font-medium ml-1 hidden sm:inline">
              Activez un abonnement pour continuer à utiliser RH Manager.
            </span>
          </p>
          <Link
            to="/app/abonnement/upgrade"
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shrink-0">
            Souscrire
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  // Mode 1 : essai en cours
  if (enEssai) {
    const days = status.trial_jours_restants ?? 0;
    const urgent = days <= 3;
    if (dismissed && !urgent) return null;

    return (
      <div
        className="relative overflow-hidden border-b border-accent-600/40 animate-slide-down"
        style={{
          background: urgent
            ? 'linear-gradient(90deg, #FFE7E7 0%, #FFF8D6 50%, #FFE7E7 100%)'
            : 'linear-gradient(90deg, #FFFDF2 0%, #FFF8D6 50%, #FFFDF2 100%)',
        }}>
        <div className="absolute inset-0 bg-dotted opacity-40 pointer-events-none" />
        <div className="relative max-w-[1500px] mx-auto px-4 lg:px-8 py-2.5 flex items-center gap-3">
          <div
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-ink-900 shadow-flat"
            style={{
              background: urgent
                ? 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)'
                : 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
              color: urgent ? '#fff' : undefined,
            }}>
            {urgent ? (
              <AlertTriangle className="w-4 h-4" strokeWidth={2.4} />
            ) : (
              <Sparkles className="w-4 h-4" strokeWidth={2.4} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-ink-900 leading-tight">
              {urgent
                ? 'Votre essai gratuit se termine bientôt.'
                : 'Vous êtes en essai gratuit.'}
              <span className="ml-1.5 inline-flex items-center gap-1 text-ink-700">
                <Clock className="w-3 h-3" />
                <span className="font-mono font-bold tabular-nums">
                  {days} jour{days > 1 ? 's' : ''} restants
                </span>
                {status.trial_end && (
                  <span className="text-ink-500 hidden sm:inline">
                    · expire le{' '}
                    {formatDateFR(status.trial_end, { day: '2-digit', month: 'long' })}
                  </span>
                )}
              </span>
            </p>
          </div>
          <Link
            to="/app/abonnement/upgrade"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-ink-900 hover:bg-ink-800 text-white text-xs font-bold transition">
            Activer mon abonnement
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/app/abonnement/upgrade"
            className="sm:hidden inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-ink-900 text-white text-xs font-bold">
            Activer <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          {!urgent && (
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem(DISMISS_KEY, '1');
                setDismissed(true);
              }}
              className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition"
              aria-label="Masquer">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Mode 2 : abonnement payant — renouvellement proche
  if (
    isActif &&
    status.jours_restants_abo !== null &&
    status.jours_restants_abo !== undefined &&
    status.jours_restants_abo <= 7
  ) {
    if (dismissed) return null;
    const days = status.jours_restants_abo;
    return (
      <div className="relative border-b border-amber-200 bg-amber-50/80 animate-slide-down">
        <div className="max-w-[1500px] mx-auto px-4 lg:px-8 py-2 flex items-center gap-3">
          <Clock className="w-4 h-4 text-amber-700 shrink-0" />
          <p className="flex-1 text-[12px] text-amber-900 font-semibold">
            Renouvellement dans{' '}
            <span className="font-mono">
              {days} jour{days > 1 ? 's' : ''}
            </span>
            <span className="text-amber-700 ml-1 hidden sm:inline">
              · échéance{' '}
              {formatDateFR(status.date_prochaine_echeance, {
                day: '2-digit',
                month: 'long',
              })}
            </span>
          </p>
          <Link
            to="/app/abonnement/upgrade"
            className="text-[12px] font-bold text-amber-900 hover:text-amber-700 inline-flex items-center gap-1">
            Prolonger <ArrowRight className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem(DISMISS_KEY, '1');
              setDismissed(true);
            }}
            className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-amber-700 hover:bg-amber-100 transition"
            aria-label="Masquer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return null;
}
