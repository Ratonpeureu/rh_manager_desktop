import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import '@/abonnement/src/abonnement.css';
import {
  Check,
  Loader2,
  AlertOctagon,
  ArrowRight,
  Sparkles,
  CreditCard,
  ShieldCheck,
  CalendarDays,
} from 'lucide-react';
import { abonnementPaypalCapturer, CapturerPaypalResult } from '@/lib/api_routes/abonnement_api';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAbonnement } from '@/lib/AbonnementContext';
import { formatDateFR, formatFCFA } from '@/lib/utils';

type State = 'loading' | 'success' | 'error';

export default function PaypalSuccessPage() {
  const [params] = useSearchParams();
  // PayPal renvoie ?token=<ORDER_ID> dans l'URL de retour
  const ordreId = params.get('token') || params.get('ordre_id') || '';
  const { refresh } = useAbonnement();

  const [state, setState] = useState<State>('loading');
  const [result, setResult] = useState<CapturerPaypalResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!ordreId) {
        setError('Référence de paiement manquante');
        setState('error');
        return;
      }
      try {
        const r = await abonnementPaypalCapturer(ordreId);
        if (cancelled) return;
        await refresh();
        setResult(r);
        setState('success');
      } catch (e: any) {
        if (cancelled) return;
        setError(e?.message || 'La capture du paiement a échoué');
        setState('error');
      }
    })();
    return () => { cancelled = true; };
  }, [ordreId, refresh]);

  // Libellé de la formule + quota
  const formuleLabel =
    result?.formule === 'par_employe'
      ? `par employé${result.nb_employes ? ` · ${result.nb_employes}` : ''}`
      : 'forfait illimité';

  return (
    <div className="abonnement-scope min-h-[70vh] flex items-center justify-center animate-fade-in">
      <div className="max-w-lg w-full">
        <div className="relative overflow-hidden rounded-3xl border border-ink-200/70 bg-paper shadow-raise-lg">
          <div
            className="pointer-events-none absolute -top-32 -right-20 w-[420px] h-[420px] rounded-full opacity-40 blur-3xl"
            style={{
              background: state === 'error'
                ? 'radial-gradient(circle, #EF444466 0%, transparent 60%)'
                : 'radial-gradient(circle, #34D39966 0%, transparent 60%)',
            }}
          />
          <div className="pointer-events-none absolute inset-0 bg-dotted opacity-30" />

          <div className="relative p-8 text-center">
            {state === 'loading' && (
              <>
                <div
                  className="inline-flex w-20 h-20 rounded-full items-center justify-center mb-5"
                  style={{
                    background: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
                    boxShadow: '0 14px 30px -8px rgba(59,130,246,0.6)',
                  }}>
                  <Loader2 className="w-10 h-10 text-white animate-spin-slow" />
                </div>
                <Badge tone="info" className="mb-3">Traitement en cours</Badge>
                <h2 className="font-display text-3xl font-black text-ink-900">
                  Confirmation du paiement…
                </h2>
                <p className="mt-2 text-ink-500 max-w-md mx-auto">
                  Nous validons votre transaction avec PayPal. Ne fermez pas cette fenêtre.
                </p>
                <div className="mt-6 flex items-center gap-2 justify-center text-[12px] text-ink-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Connexion sécurisée
                </div>
              </>
            )}

            {state === 'success' && result && (
              <>
                <div
                  className="inline-flex w-20 h-20 rounded-full items-center justify-center mb-5 animate-scale-in"
                  style={{
                    background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
                    boxShadow: '0 14px 30px -8px rgba(16,185,129,0.6)',
                  }}>
                  <Check className="w-10 h-10 text-white" strokeWidth={3} />
                </div>
                <Badge tone="success" className="mb-3">Paiement confirmé</Badge>
                <h2 className="font-display text-3xl font-black text-ink-900">
                  Bienvenue parmi nous
                </h2>
                <p className="mt-2 text-ink-500 max-w-md mx-auto">
                  Votre abonnement{' '}
                  <span className="font-bold text-ink-900">{result.mois_couverts} mois</span>{' '}
                  ({formuleLabel}) est désormais actif.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <SuccessFact
                    label="Montant payé"
                    value={formatFCFA(result.montant_fcfa)}
                    Icon={CreditCard}
                  />
                  <SuccessFact
                    label="Prochaine échéance"
                    value={formatDateFR(result.nouvelle_echeance)}
                    Icon={CalendarDays}
                  />
                </div>

                <div className="mt-6 flex gap-2 justify-center">
                  <Link to="/app">
                    <Button variant="accent" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      Accéder à mon espace
                    </Button>
                  </Link>
                  <Link to="/app/abonnement">
                    <Button variant="outline" size="lg">Voir le reçu</Button>
                  </Link>
                </div>
              </>
            )}

            {state === 'error' && (
              <>
                <div
                  className="inline-flex w-20 h-20 rounded-full items-center justify-center mb-5 animate-scale-in"
                  style={{
                    background: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
                    boxShadow: '0 14px 30px -8px rgba(239,68,68,0.6)',
                  }}>
                  <AlertOctagon className="w-10 h-10 text-white" strokeWidth={2.4} />
                </div>
                <Badge tone="danger" className="mb-3">Échec de la capture</Badge>
                <h2 className="font-display text-3xl font-black text-ink-900">
                  Paiement non finalisé
                </h2>
                <p className="mt-2 text-ink-500 max-w-md mx-auto">
                  {error ||
                    "Une erreur est survenue pendant la validation du paiement. Aucun montant n'a été débité."}
                </p>

                <div className="mt-6 flex gap-2 justify-center">
                  <Link to="/app/abonnement/upgrade">
                    <Button variant="accent" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      Réessayer
                    </Button>
                  </Link>
                  <Link to="/app/abonnement">
                    <Button variant="ghost">Annuler</Button>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SuccessFact({ label, value, Icon }: { label: string; value: string; Icon: any }) {
  return (
    <div className="rounded-xl bg-paper border border-ink-200/60 p-3 text-left">
      <div className="flex items-center gap-1.5 text-ink-500 mb-0.5">
        <Icon className="w-3 h-3" />
        <p className="text-[10px] uppercase tracking-[.14em] font-bold">{label}</p>
      </div>
      <p className="text-sm font-bold text-ink-900 truncate">{value}</p>
    </div>
  );
}