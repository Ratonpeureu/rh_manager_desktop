import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Receipt,
  Wallet,
  CreditCard,
  ChevronDown,
  FileText,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { API_BASE } from '@/lib/api';
import { PaiementAbo } from '@/lib/api_routes/abonnement_api'
import { formatDateFR, formatDateTimeFR, formatFCFA, cn } from '@/lib/utils';
import { Panel, EmptyState } from './ui/Panel';
import { Badge } from './ui/Badge';
import { tt } from '@/i18n/translate';

const STATUT_BADGE: Record<
  PaiementAbo['statut'],
  { label: string; tone: 'success' | 'warning' | 'danger'; Icon: any }
> = {
  confirme:    { label: tt("Confirmé"),   tone: 'success', Icon: CheckCircle2 },
  en_attente:  { label: tt("En attente"), tone: 'warning', Icon: Clock },
  rejete:      { label: tt("Rejeté"),     tone: 'danger',  Icon: XCircle },
};

function preuveFilename(p: PaiementAbo): string | null {
  if (!p.preuve_url) return null;
  const segs = p.preuve_url.split('/');
  return segs[segs.length - 1] || null;
}

function preuveFullUrl(p: PaiementAbo): string | null {
  if (!p.preuve_url) return null;
  return p.preuve_url.startsWith('http') ? p.preuve_url : `${API_BASE}${p.preuve_url}`;
}

export function PaiementsHistorique({ paiements }: { paiements: PaiementAbo[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <Panel
      title={tt("Historique des paiements")}
      subtitle={tt("{{count}} transaction(s)", { count: paiements.length })}
      icon={<Receipt className="w-4 h-4" strokeWidth={2.4} />}>
      {paiements.length === 0 ? (
        <EmptyState
          title={tt("Aucun paiement enregistré")}
          description={tt("Vos paiements et reçus apparaîtront ici après le premier règlement.")}
          icon={<Wallet className="w-6 h-6" />}
        />
      ) : (
        <div className="space-y-2">
          {paiements.map((p, i) => {
            const sb = STATUT_BADGE[p.statut];
            const isOpen = expanded === p.id;
            const isPaypal = p.reference_virement?.startsWith('PAYPAL-') ?? false;
            const filename = preuveFilename(p);
            const fullUrl = preuveFullUrl(p);
            const isParEmploye = p.formule === 'par_employe';

            return (
              <div
                key={p.id}
                className="rounded-xl border border-ink-200/60 bg-paper overflow-hidden animate-fade-in"
                style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}>
                <button
                  onClick={() => setExpanded(isOpen ? null : p.id)}
                  className="w-full flex items-center gap-3 p-3.5 hover:bg-ink-50/60 transition text-start">
                  <div
                    className="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-flat"
                    style={{
                      background: isPaypal
                        ? 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)'
                        : 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                      color: isPaypal ? '#fff' : '#0B0A07',
                    }}>
                    {isPaypal ? <CreditCard className="w-5 h-5" /> : <Wallet className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <p className="text-sm font-bold text-ink-900">
                        {formatFCFA(p.montant_fcfa)}
                        <span className="text-ink-500 font-medium ms-1.5">{tt("· {{mois_couverts}} mois", { mois_couverts: p.mois_couverts })}</span>
                      </p>
                      <Badge tone={sb.tone}>
                        <sb.Icon className="w-2.5 h-2.5" /> {sb.label}
                      </Badge>
                      <Badge tone="neutral">
                        {isParEmploye ? `Par employé${p.nb_employes ? ` (${p.nb_employes})` : ''}` : tt("Forfait")}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-500 truncate">
                      {isPaypal ? tt("Carte bancaire (PayPal)") : tt("Virement bancaire")}
                      {' · '}
                      <span className="font-mono">{p.reference_virement || '—'}</span>
                    </p>
                  </div>
                  <div className="text-end shrink-0 hidden sm:block">
                    <p className="text-[11px] text-ink-500">
                      {formatDateFR(p.created_at, { day: '2-digit', month: 'short' })}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-ink-500 transition-transform shrink-0',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 border-t border-ink-200/50 bg-ink-50/30 animate-fade-in space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-[12px]">
                      <Detail label={tt("Montant")} value={formatFCFA(p.montant_fcfa)} />
                      <Detail label={tt("Mois couverts")} value={`${p.mois_couverts}`} />
                      <Detail label={tt("Formule")} value={isParEmploye ? 'Par employé' : 'Forfait'} />
                      <Detail
                        label={tt("Nb employés")}
                        value={p.nb_employes !== null ? String(p.nb_employes) : '—'}
                      />
                      <Detail label={tt("Soumis le")} value={formatDateTimeFR(p.created_at)} />
                      <Detail
                        label={tt("Confirmé le")}
                        value={p.confirme_le ? formatDateTimeFR(p.confirme_le) : '—'}
                      />
                      <Detail label={tt("Début période")} value={formatDateFR(p.periode_debut)} />
                      <Detail label={tt("Fin période")} value={formatDateFR(p.periode_fin)} />
                    </div>

                    {p.note_entreprise && (
                      <div className="rounded-lg bg-white border border-ink-200/50 p-3">
                        <p className="text-[10px] uppercase tracking-[.14em] font-semibold text-ink-500 mb-1">{tt("Votre note")}</p>
                        <p className="text-[12px] text-ink-700">{p.note_entreprise}</p>
                      </div>
                    )}

                    {p.note_admin && (
                      <div className="rounded-lg bg-blue-50 border border-blue-200/50 p-3">
                        <p className="text-[10px] uppercase tracking-[.14em] font-semibold text-blue-700 mb-1 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />{" "}{tt("Réponse administrateur")}</p>
                        <p className="text-[12px] text-blue-900">{p.note_admin}</p>
                      </div>
                    )}

                    {filename && (
                      <div className="rounded-lg bg-white border border-ink-200/50 p-3 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-ink-500" />
                        <span className="text-[12px] text-ink-700 flex-1 truncate font-mono">
                          {filename}
                        </span>
                        {fullUrl && (
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-ink-700 hover:text-ink-900">{tt("Voir")}{" "}<ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <Badge tone="info">{tt("Preuve jointe")}</Badge>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[.14em] font-semibold text-ink-500 mb-0.5">
        {label}
      </p>
      <p className="text-[12px] font-semibold text-ink-900">{value}</p>
    </div>
  );
}