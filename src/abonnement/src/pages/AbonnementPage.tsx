import React from 'react';
import '@/abonnement/src/abonnement.css';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  RefreshCw,
  Receipt,
  History,
  Repeat,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useAbonnement } from '@/lib/AbonnementContext';
import { formatDateFR } from '@/lib/utils';
import { StatutAbonnementCard } from '../components/StatutAbonnementCard';
import { PaiementsHistorique } from '../components/PaiementsHistorique';
import { Panel, EmptyState } from '../components/ui/Panel';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export default function AbonnementPage() {
  const { status, loading, error, refresh, isActif } = useAbonnement();

  // ── Premier chargement (pas encore de statut) ─────────────────
  if (loading && !status) {
    return (
      <div className="abonnement-scope space-y-6">
        <div className="h-48 rounded-2xl bg-ink-100 animate-shimmer" />
        <div className="h-64 rounded-2xl bg-ink-100 animate-shimmer" />
      </div>
    );
  }

  // ── Erreur réseau au tout premier chargement ──────────────────
  if (error && !status) {
    return (
      <div className="abonnement-scope">
        <Panel
          title="Abonnement"
          subtitle="Gestion de votre abonnement"
          icon={<Receipt className="w-4 h-4" strokeWidth={2.4} />}>
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-red-100 text-red-600">
              <AlertTriangle className="w-5 h-5" strokeWidth={2.4} />
            </div>
            <p className="text-sm font-semibold text-red-700">
              Impossible de charger votre abonnement
            </p>
            <p className="text-xs text-ink-500">{error}</p>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => refresh()}>
              Réessayer
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  const paiements = status?.paiements ?? [];
  const historiqueFormule = status?.historique_formule ?? [];

  return (
    <div className="abonnement-scope space-y-6">
      {/* En-tête + action de rafraîchissement */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-black text-ink-900 tracking-tight">
            Mon abonnement
          </h1>
          <p className="text-sm text-ink-500 mt-0.5">
            Statut, échéances et historique de paiement.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            />
          }
          onClick={() => refresh()}
          disabled={loading}>
          Actualiser
        </Button>
      </div>

      {/* Carte de statut (statut, tarif, échéance, quota employés…) */}
      <StatutAbonnementCard />

      {/* Actions */}
      <Panel
        title="Gérer mon abonnement"
        subtitle="Activer, prolonger ou changer de formule"
        icon={<Repeat className="w-4 h-4" strokeWidth={2.4} />}>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link to="/app/abonnement/upgrade" className="sm:flex-1">
            <Button
              variant={isActif ? 'primary' : 'accent'}
              fullWidth
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4" />}>
              {isActif ? 'Prolonger mon abonnement' : 'Activer mon abonnement'}
            </Button>
          </Link>
        </div>
      </Panel>

      {/* Historique des paiements (données backend) */}
      <PaiementsHistorique paiements={paiements} />

      {/* Historique des changements de formule (si présent côté backend) */}
      {historiqueFormule.length > 0 && (
        <Panel
          title="Historique des formules"
          subtitle={`${historiqueFormule.length} changement${
            historiqueFormule.length > 1 ? 's' : ''
          }`}
          icon={<History className="w-4 h-4" strokeWidth={2.4} />}>
          <div className="space-y-2">
            {historiqueFormule.map((h, i) => (
              <div
                key={`${h.date}-${i}`}
                className="flex items-center gap-3 rounded-xl border border-ink-200/60 bg-paper p-3.5 animate-fade-in"
                style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}>
                <div className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center bg-ink-900 text-white">
                  <Repeat className="w-4 h-4" strokeWidth={2.2} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge tone="neutral">
                      {h.ancienne === 'par_employe' ? 'Par employé' : 'Forfait'}
                    </Badge>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-500" />
                    <Badge tone="info">
                      {h.nouvelle === 'par_employe'
                        ? `Par employé${h.nb_employes ? ` (${h.nb_employes})` : ''}`
                        : 'Forfait'}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-ink-500 mt-0.5">
                    {formatDateFR(h.date)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Aucun paiement / aucune donnée — état vide cohérent */}
      {!loading && status && paiements.length === 0 && historiqueFormule.length === 0 && (
        <Panel
          title="Historique"
          icon={<Receipt className="w-4 h-4" strokeWidth={2.4} />}>
          <EmptyState
            title="Aucun historique pour le moment"
            description="Vos paiements et changements de formule apparaîtront ici."
            icon={
              <Loader2 className="w-6 h-6" />
            }
          />
        </Panel>
      )}
    </div>
  );
}