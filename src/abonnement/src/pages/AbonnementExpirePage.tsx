import '@/abonnement/src/abonnement.css'; 
import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  Sparkles,
  ShieldOff,
  Database,
  Clock,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useAbonnement } from '@/lib/AbonnementContext';
import { formatDateFR } from '@/lib/utils';
import { tt } from '@/i18n/translate';

export default function AbonnementExpirePage() {
  const { status, statutLive } = useAbonnement();
  const wasTrial = statutLive === 'expire' && (status?.trial_end ? new Date(status.trial_end) > new Date(0) : false);
  // Heuristique : on considère "essai terminé" si l'abo n'a jamais eu de date_prochaine_echeance
  const fromTrial = !status?.date_prochaine_echeance;

  const isSuspendu = statutLive === 'suspendu';
  const isIntrouvable = statutLive === 'introuvable';

  return (

    <div className="abonnement-scope min-h-[70vh] flex items-center justify-center animate-fade-in">
      <div className="max-w-2xl w-full">
        <div className="relative overflow-hidden rounded-3xl border border-ink-200/70 bg-paper shadow-raise-lg">
          <div
            className="pointer-events-none absolute -top-32 -end-20 w-[420px] h-[420px] rounded-full opacity-40 blur-3xl"
            style={{ background: 'radial-gradient(circle, #F8717166 0%, transparent 60%)' }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 -start-16 w-[320px] h-[320px] rounded-full opacity-30 blur-3xl"
            style={{ background: 'radial-gradient(circle, #F5C51844 0%, transparent 60%)' }}
          />
          <div className="pointer-events-none absolute inset-0 bg-dotted opacity-30" />

          <div className="relative p-8 sm:p-10">
            <div className="flex items-start gap-5 flex-wrap">
              <div
                className="shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-raise"
                style={{
                  background: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
                  boxShadow: '0 14px 30px -8px rgba(239,68,68,0.55)',
                }}>
                <AlertOctagon className="w-9 h-9" strokeWidth={2.2} />
              </div>
              <div className="flex-1 min-w-0">
                <Badge tone="danger" className="mb-2">
                  {isSuspendu
                    ? tt("Abonnement suspendu")
                    : isIntrouvable
                    ? tt("Abonnement introuvable")
                    : fromTrial
                    ? tt("Essai terminé")
                    : tt("Abonnement expiré")}
                </Badge>
                <h1 className="font-display text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">
                  {fromTrial ? (
                    <>{tt("Votre essai gratuit est")}{" "}<span className="text-red-600">{tt("terminé")}</span>
                    </>
                  ) : isSuspendu ? (
                    <>{tt("Votre abonnement est")}{" "}<span className="text-red-600">suspendu</span>
                    </>
                  ) : (
                    <>{tt("Votre abonnement a")}{" "}<span className="text-red-600">{tt("expiré")}</span>
                    </>
                  )}
                </h1>
                <p className="mt-2 text-sm sm:text-base text-ink-600">
                  {fromTrial &&
                    tt("Pour continuer à utiliser RH Manager, activez votre abonnement. Vos données sont conservées en lieu sûr.")}
                  {!fromTrial && !isSuspendu &&
                    tt("Votre dernier paiement couvrait la période jusqu'au {{formatDateFR}}. Régularisez votre situation pour reprendre l'accès complet.", { formatDateFR: formatDateFR(
                      status?.date_prochaine_echeance,
                    ) })}
                  {isSuspendu &&
                    tt("Contactez notre support pour rétablir votre accès.")}
                </p>
              </div>
            </div>

            <div className="mt-7 grid sm:grid-cols-3 gap-3">
              <ReassureCard
                Icon={Database}
                title={tt("Données préservées")}
                subtitle={tt("Vos employés, pointages et bulletins restent intacts.")}
                tint="emerald"
              />
              <ReassureCard
                Icon={Clock}
                title={tt("Reprise immédiate")}
                subtitle={tt("Activation instantanée après paiement par carte.")}
                tint="blue"
              />
              <ReassureCard
                Icon={ShieldOff}
                title={tt("Aucune perte")}
                subtitle={tt("Sauvegardes quotidiennes conservées 90 jours.")}
                tint="violet"
              />
            </div>

            <div className="mt-7 pt-6 border-t border-ink-200/60 flex flex-col sm:flex-row sm:items-center gap-3">
              <Link to="/app/abonnement/upgrade" className="flex-1">
                <Button
                  variant="accent"
                  size="lg"
                  fullWidth
                  rightIcon={<ArrowRight className="w-4 h-4" />}>{tt("Activer mon abonnement")}</Button>
              </Link>
              <Link to="/app/abonnement">
                <Button variant="outline" size="lg">{tt("Consulter mes paiements")}</Button>
              </Link>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-ink-500">
              <Sparkles className="w-3 h-3 text-accent-600" />{tt("Forfait dès 50 000 FCFA / mois · ou 2 700 FCFA / employé · sans engagement")}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReassureCard({
  Icon, title, subtitle, tint,
}: { Icon: any; title: string; subtitle: string; tint: 'emerald' | 'blue' | 'violet' }) {
  const tints = {
    emerald: { g: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', s: '#10B981' },
    blue:    { g: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)', s: '#3B82F6' },
    violet:  { g: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)', s: '#8B5CF6' },
  }[tint];

  return (
    <div className="rounded-2xl bg-paper border border-ink-200/60 p-4 hover:shadow-flat transition">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-white mb-3"
        style={{ background: tints.g, boxShadow: `0 6px 14px -4px ${tints.s}80` }}>
        <Icon className="w-5 h-5" strokeWidth={2.2} />
      </div>
      <p className="font-display font-bold text-ink-900">{title}</p>
      <p className="text-[12px] text-ink-500 mt-0.5">{subtitle}</p>
    </div>
  );
}