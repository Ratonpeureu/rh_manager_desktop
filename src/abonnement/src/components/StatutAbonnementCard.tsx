import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Clock,
  CheckCircle2,
  AlertOctagon,
  ArrowRight,
  CalendarDays,
  Wallet,
  Repeat,
  Users,
} from 'lucide-react';
import { useAbonnement } from '@/lib/AbonnementContext';
import { formatDateFR, formatFCFA } from '@/lib/utils';
import { Button } from './ui/Button';
import { Badge, StatusDot } from './ui/Badge';

const STATUT_META: Record<
  string,
  { label: string; gradient: string; solid: string; bg: string; text: string; Icon: any }
> = {
  trial: {
    label: 'Essai gratuit',
    Icon: Sparkles,
    gradient: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
    solid: '#F5C518', bg: '#FFF8D6', text: '#7A5C00',
  },
  actif: {
    label: 'Actif',
    Icon: CheckCircle2,
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    solid: '#10B981', bg: '#D1FAE5', text: '#065F46',
  },
  expire: {
    label: 'Expiré',
    Icon: AlertOctagon,
    gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
    solid: '#EF4444', bg: '#FEE2E2', text: '#991B1B',
  },
  suspendu: {
    label: 'Suspendu',
    Icon: AlertOctagon,
    gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)',
    solid: '#64748B', bg: '#E2E8F0', text: '#334155',
  },
  introuvable: {
    label: 'Indisponible',
    Icon: AlertOctagon,
    gradient: 'linear-gradient(135deg, #A8A29E 0%, #57534E 100%)',
    solid: '#78716C', bg: '#E7E5E4', text: '#44403C',
  },
};

export function StatutAbonnementCard() {
  const { status, loading, statutLive } = useAbonnement();

  if (!status && !loading) return null;

  const m = STATUT_META[statutLive] ?? STATUT_META.introuvable;

  const isTrial = statutLive === 'trial';
  const isActif = statutLive === 'actif';
  const isExpire = statutLive === 'expire' || statutLive === 'suspendu';

  const days = isTrial ? status?.trial_jours_restants : status?.jours_restants_abo;
  const totalTrial = status?.trial_jours ?? 14;

  const progress =
    isTrial && days !== null && days !== undefined && totalTrial > 0
      ? Math.max(0, Math.min(100, ((totalTrial - days) / totalTrial) * 100))
      : isActif && days !== null && days !== undefined
      ? Math.max(0, Math.min(100, ((30 - Math.min(30, days)) / 30) * 100))
      : 100;

  // Formule active
  const formule = status?.formule;
  const isParEmploye = formule === 'par_employe';

  const nbEmployes = status?.nb_employes_actifs ?? 0;
  const nbAutorises = status?.nb_employes_autorises;        // null/undefined = illimité
  const prixUnitaire = status?.prix_par_employe_fcfa ?? 0;
  const prixForfait = status?.prix_forfait_fcfa ?? 0;

  // Tarif mensuel — on fait confiance au backend (le calcul par_employe se fait
  // sur le pack, pas sur le nombre d'employés actifs).
  const tarifMensuel =
    status?.prochain_montant_estime_fcfa ??
    (isParEmploye ? 0 : prixForfait);

  // Hint sous le tarif (formule par_employe uniquement)
  const tarifHint =
    isParEmploye && nbAutorises
      ? `${formatFCFA(prixUnitaire)} × ${nbAutorises}`
      : undefined;

  // Affichage du quota d'employés
  const quotaLabel = nbAutorises != null
    ? `${nbEmployes} / ${nbAutorises}`
    : `${nbEmployes} / ∞`;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper shadow-raise">
      <div
        className="pointer-events-none absolute -top-24 -right-16 w-[380px] h-[380px] rounded-full opacity-40 blur-3xl"
        style={{ background: `radial-gradient(circle, ${m.solid}55 0%, transparent 60%)` }}
      />
      <div className="pointer-events-none absolute inset-0 bg-dotted opacity-30" />

      <div className="relative p-6 sm:p-7">
        <div className="flex items-start gap-4 flex-wrap">
          <div
            className="shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-raise"
            style={{ background: m.gradient, boxShadow: `0 10px 22px -8px ${m.solid}90` }}>
            <m.Icon className="w-7 h-7" strokeWidth={2.2} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <Badge tone="neutral" className="!bg-ink-900 !text-white !border-ink-900">
                Abonnement
              </Badge>
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-[.14em]"
                style={{ background: m.bg, color: m.text }}>
                <StatusDot
                  tone={isActif ? 'success' : isTrial ? 'accent' : 'danger'}
                  pulse={isActif || isTrial}
                />
                {m.label}
              </span>
              {formule && (
                <Badge tone="info">
                  {isParEmploye
                    ? `Par employé · ${quotaLabel}`
                    : 'Forfait illimité'}
                </Badge>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-black text-ink-900 tracking-tight leading-tight">
              {isTrial && (
                <>
                  Il vous reste{' '}
                  <span className="relative inline-block">
                    <span className="relative z-10 tabular-nums">{days ?? '—'}</span>
                    <span
                      className="absolute left-0 right-0 bottom-1 h-2 -z-0 rounded-sm opacity-60"
                      style={{ background: 'linear-gradient(90deg, #F5C518 0%, transparent 100%)' }}
                    />
                  </span>{' '}
                  jour{(days ?? 0) > 1 ? 's' : ''} d'essai
                </>
              )}
              {isActif && (
                <>
                  Abonnement actif jusqu'au{' '}
                  <span className="text-accent-700">
                    {formatDateFR(status?.date_prochaine_echeance)}
                  </span>
                </>
              )}
              {isExpire && <>Votre abonnement a expiré</>}
            </h1>

            <p className="mt-1.5 text-sm text-ink-500 max-w-xl">
              {isTrial &&
                `Profitez de toutes les fonctionnalités, sans engagement. Activez votre abonnement à tout moment.`}
              {isActif &&
                `${status?.mois_prepaye_restants ?? 0} mois prépayés à venir · Renouvellement ${
                  status?.auto_renouvellement ? 'automatique' : 'manuel'
                }.`}
              {isExpire &&
                `Pour reprendre l'accès à votre espace RH, réglez votre abonnement ci-dessous.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {(isTrial || isExpire) && (
              <Link to="/app/abonnement/upgrade">
                <Button variant="accent" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Activer maintenant
                </Button>
              </Link>
            )}
            {isActif && (
              <Link to="/app/abonnement/upgrade">
                <Button variant="primary" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Prolonger
                </Button>
              </Link>
            )}
          </div>
        </div>

        {(isTrial || isActif) && (
          <div className="mt-6">
            <div className="flex items-center justify-between text-[11px] font-semibold text-ink-500 mb-1.5">
              <span className="uppercase tracking-[.14em]">
                {isTrial ? "Période d'essai" : 'Période courante'}
              </span>
              <span className="font-mono tabular-nums text-ink-700">
                {days ?? '—'} j restant{(days ?? 0) > 1 ? 's' : ''}
              </span>
            </div>
            <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
              <div
                className="h-full transition-all duration-700 ease-out"
                style={{
                  width: `${progress}%`,
                  background: m.gradient,
                  boxShadow: `0 0 8px ${m.solid}80`,
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KeyFact
            label={isParEmploye ? 'Estimation mensuelle' : 'Tarif mensuel'}
            value={formatFCFA(tarifMensuel)}
            Icon={Wallet}
            hint={tarifHint}
          />
          <KeyFact
            label={isTrial ? "Fin de l'essai" : 'Prochaine échéance'}
            value={formatDateFR(isTrial ? status?.trial_end : status?.date_prochaine_echeance)}
            Icon={CalendarDays}
          />
          <KeyFact
            label={isParEmploye ? 'Employés' : 'Mois prépayés'}
            value={
              isParEmploye
                ? quotaLabel
                : `${status?.mois_prepaye_restants ?? 0} restants`
            }
            Icon={isParEmploye ? Users : Clock}
            hint={
              isParEmploye && nbAutorises != null
                ? nbEmployes >= nbAutorises
                  ? 'Quota atteint'
                  : `${nbAutorises - nbEmployes} place${nbAutorises - nbEmployes > 1 ? 's' : ''} libre${nbAutorises - nbEmployes > 1 ? 's' : ''}`
                : undefined
            }
          />
          <KeyFact
            label="Renouvellement"
            value={status?.auto_renouvellement ? 'Automatique' : 'Manuel'}
            Icon={Repeat}
          />
        </div>
      </div>
    </div>
  );
}

function KeyFact({
  label,
  value,
  Icon,
  hint,
}: {
  label: string;
  value: string;
  Icon: any;
  hint?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-paper border border-ink-200/60 p-3.5 hover:shadow-flat transition-shadow">
      <div className="flex items-center gap-2 text-ink-500 mb-1">
        <Icon className="w-3.5 h-3.5" strokeWidth={2.2} />
        <p className="text-[10px] uppercase tracking-[.14em] font-semibold">{label}</p>
      </div>
      <p className="text-sm font-bold text-ink-900 truncate">{value}</p>
      {hint && <p className="text-[10px] text-ink-500 font-mono mt-0.5 truncate">{hint}</p>}
    </div>
  );
}