import React, { useEffect, useMemo, useState, createElement } from 'react';
import {
  Wallet,
  FileText,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  X,
  Download,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  Clock,
  AlertCircle,
  Receipt,
  CreditCard,
  Building2,
  Smartphone,
  Banknote,
  Shield } from
'lucide-react';
import {
  useApi,
  fmtFcfa,
  type BulletinResume,
  type MoyenPaiement,
  type RegimePaie } from
'../lib/api';
import { Panel, EmptyState } from '../components/Panel';
import { Badge } from '../components/Badge';
import { Skeleton, SkeletonList } from '../components/Skeleton';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
type Props = {
  onBack?: () => void;
};
type BulletinDetail = BulletinResume & {
  jours_ouvres_theoriques: number;
  jours_travailles: number;
  jours_absence: number;
  jours_conge_pris: number;
  taux_presence_pct: number;
  heures_normales: number;
  heures_sup_25: number;
  heures_sup_50: number;
  total_retards_min: number;
  retenue_retards: number;
  prime_hs_25: number;
  prime_hs_50: number;
  regles_appliquees: Array<{
    code: string;
    libelle: string;
    montant: number;
    imposable: boolean;
    categorie: string;
  }>;
  regles_rejetees: Array<{
    code: string;
    libelle: string;
    motif: string;
    categorie: string;
  }>;
  cotis_ipres_a_sal: number;
  cotis_ipres_b_sal: number;
  cotis_css_sal: number;
  trimf: number;
  ir: number;
  cotis_ipres_a_pat: number;
  cotis_ipres_b_pat: number;
  cotis_css_pat: number;
  total_cotis_pat: number;
  avances_deduites: number;
  autres_retenues: number;
  elements_manuels_detail: any[];
  salaire_imposable: number;
  prix_heure: number;
  date_paiement?: string | null;
};
export function BulletinsPage({ onBack }: Props) {
  const api = useApi();
  const [bulletins, setBulletins] = useState<BulletinResume[] | null>(null);
  const [regime, setRegime] = useState<RegimePaie | null>(null);
  const [moyen, setMoyen] = useState<MoyenPaiement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
    api('/bulletins').catch(() => []),
    api('/regime-paie').catch(() => null),
    api('/moyen-paiement').catch(() => null)]
    ).then(([b, r, m]) => {
      if (!alive) return;
      setBulletins(Array.isArray(b) ? b : []);
      setRegime(r as RegimePaie | null);
      setMoyen(m as MoyenPaiement | null);
    });
    return () => {
      alive = false;
    };
  }, [api]);
  const loading = bulletins === null;
  const dernier = bulletins?.[0];
  const totalAnnee = useMemo(() => {
    if (!bulletins) return 0;
    const annee = new Date().getFullYear().toString();
    return bulletins.
    filter((b) => b.periode.startsWith(annee) && b.statut === 'paye').
    reduce((s, b) => s + b.net_a_payer, 0);
  }, [bulletins]);
  const evolution = useMemo(() => {
    if (!bulletins || bulletins.length < 2) return 0;
    const [last, prev] = bulletins;
    if (!prev?.net_a_payer) return 0;
    return (last.net_a_payer - prev.net_a_payer) / prev.net_a_payer * 100;
  }, [bulletins]);
  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div
        className="relative overflow-hidden rounded-2xl border border-ink-200/70 bg-white shadow-raise"
        style={{
          boxShadow:
          '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
        }}>
        
        <div
          className="pointer-events-none absolute -top-32 -end-20 w-[420px] h-[420px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
            'radial-gradient(circle, rgba(52,211,153,0.4) 0%, transparent 60%)'
          }} />
        
        <div className="pointer-events-none absolute inset-0 bg-dotted bg-dot-18 opacity-40" />
        <div className="relative px-6 sm:px-8 py-6">
          {onBack &&
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-900 mb-3 transition-colors">
            
              <ArrowLeft className="w-3.5 h-3.5" />{" "}{tt("Retour")}</button>
          }
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-ink-900 text-white text-[10px] font-bold uppercase tracking-[.16em] shadow-raise mb-3">
            <Wallet className="w-3 h-3" />{" "}{tt("Bulletins de paie")}</div>
          <h1 className="text-3xl sm:text-4xl font-black text-ink-900 tracking-tight leading-tight">{tt("Votre")}{" "}<span className="font-display italic font-normal">{tt("rémunération")}</span>
          </h1>
          <p className="mt-2 text-sm text-ink-500 max-w-xl">{tt("Historique de vos bulletins, détail des primes, cotisations et net à payer.")}</p>
        </div>
      </div>

      {/* RÉSUMÉ */}
      {loading ?
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) =>
        <Skeleton key={i} height="h-32" />
        )}
        </div> :

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <SummaryCard
          label={tt("Dernier net")}
          value={dernier ? fmtFcfa(dernier.net_a_payer) : '—'}
          sub={
          dernier ?
          `${dernier.periode} · ${statutLabel(dernier.statut)}` :
          'aucun bulletin'
          }
          Icon={Wallet}
          gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
          solid="#10B981"
          extra={
          dernier && evolution !== 0 ?
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-bold ${evolution > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            
                  {evolution > 0 ?
            <TrendingUp className="w-3 h-3" /> :

            <TrendingDown className="w-3 h-3" />
            }{tt("{{toFixed}}% vs mois précédent", { toFixed: Math.abs(evolution).toFixed(1) })}</span> :
          null
          } />
        
          <SummaryCard
          label={tt("Cumul année")}
          value={fmtFcfa(totalAnnee)}
          sub={`${bulletins?.filter((b) => b.statut === 'paye').length || 0} bulletin${(bulletins?.filter((b) => b.statut === 'paye').length || 0) > 1 ? 's' : ''} payé${(bulletins?.filter((b) => b.statut === 'paye').length || 0) > 1 ? 's' : ''}`}
          Icon={TrendingUp}
          gradient="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)"
          solid="#F5C518" />
        
          <SummaryCard
          label={tt("Régime de paie")}
          value={regime?.libelle || regime?.code || '—'}
          sub={
          regime?.date_debut ?
          `depuis ${fmtD(regime.date_debut)}` :
          'régime standard'
          }
          Icon={Shield}
          gradient="linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)"
          solid="#7C3AED" />
        
        </div>
      }

      {/* MOYEN DE PAIEMENT */}
      {moyen && <MoyenPaiementCard moyen={moyen} />}

      {/* LISTE BULLETINS */}
      <Panel
        title={tt("Historique")}
        subtitle={
        loading ?
        '' :
        `${bulletins?.length || 0} bulletin${(bulletins?.length || 0) > 1 ? 's' : ''}`
        }
        icon={<FileText className="w-4 h-4" />}>
        
        {loading ?
        <SkeletonList count={4} height="h-20" /> :
        !bulletins?.length ?
        <EmptyState
          title={tt("Aucun bulletin")}
          description={tt("Vos bulletins de paie apparaîtront ici dès qu'ils seront émis.")}
          icon={<Receipt className="w-7 h-7" />} /> :


        <div className="space-y-2">
            {bulletins.map((b, i) =>
          <BulletinRow
            key={b.id}
            b={b}
            delay={i * 40}
            onOpen={() => setSelectedId(b.id)} />

          )}
          </div>
        }
      </Panel>

      {/* DRAWER DÉTAIL */}
      {selectedId &&
      <BulletinDrawer
        bulletinId={selectedId}
        onClose={() => setSelectedId(null)} />

      }
    </div>);

}
/* ─── SUMMARY CARD ─────────────────────────────────────────────── */
function SummaryCard({
  label,
  value,
  sub,
  Icon,
  gradient,
  solid,
  extra








}: {label: string;value: string;sub?: string;Icon: any;gradient: string;solid: string;extra?: React.ReactNode;}) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl bg-white border border-ink-200/70 p-5"
      style={{
        boxShadow:
        '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)'
      }}>
      
      <div
        className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full opacity-30 blur-2xl"
        style={{
          background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)`
        }} />
      
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-[.14em] text-ink-500 font-semibold">
            {label}
          </p>
          <p className="mt-2 text-2xl font-black tracking-tight text-ink-900 leading-tight tabular-nums truncate">
            {value}
          </p>
          {sub && <p className="mt-1.5 text-xs text-ink-500">{sub}</p>}
          {extra && <div className="mt-2">{extra}</div>}
        </div>
        <div
          className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{
            background: gradient,
            boxShadow: `0 8px 20px -6px ${solid}80`
          }}>
          
          <Icon className="w-6 h-6" strokeWidth={2.4} />
        </div>
      </div>
      <div
        className="absolute start-0 end-0 bottom-0 h-1"
        style={{
          background: gradient
        }} />
      
    </div>);

}
/* ─── MOYEN PAIEMENT ───────────────────────────────────────────── */
function MoyenPaiementCard({ moyen }: {moyen: MoyenPaiement;}) {
  const mode = moyen.mode_principal || 'especes';
  const meta = {
    virement_bancaire: {
      Icon: Building2,
      label: tt("Virement bancaire"),
      color: '#0891B2'
    },
    mobile_money: {
      Icon: Smartphone,
      label: tt("Mobile Money"),
      color: '#F59E0B'
    },
    especes: {
      Icon: Banknote,
      label: tt("Espèces"),
      color: '#10B981'
    },
    cheque: {
      Icon: CreditCard,
      label: tt("Chèque"),
      color: '#6366F1'
    }
  }[mode] || {
    Icon: CreditCard,
    label: mode,
    color: '#6B7280'
  };
  return (
    <Panel
      title={tt("Mode de paiement")}
      icon={<CreditCard className="w-4 h-4" />}
      right={
      moyen.valide ?
      <Badge label={tt("Validé RH")} tone="success" /> :

      <Badge label={tt("En attente")} tone="warn" />

      }>
      
      <div className="flex items-center gap-4">
        <div
          className="shrink-0 w-14 h-14 rounded-xl flex items-center justify-center text-white shadow-raise"
          style={{
            background: meta.color,
            boxShadow: `0 8px 20px -6px ${meta.color}80`
          }}>
          
          <meta.Icon className="w-7 h-7" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink-900">{meta.label}</p>
          {mode === 'virement_bancaire' &&
          <p className="text-xs text-ink-500 mt-0.5">
              {moyen.banque_nom || '—'} ·{' '}
              <span className="font-mono">{moyen.numero_compte || '****'}</span>
            </p>
          }
          {mode === 'mobile_money' &&
          <p className="text-xs text-ink-500 mt-0.5">
              {moyen.operateur_mobile || '—'} ·{' '}
              <span className="font-mono">
                {moyen.numero_mobile_money || '****'}
              </span>
            </p>
          }
          {(mode === 'especes' || mode === 'cheque') &&
          <p className="text-xs text-ink-500 mt-0.5">{tt("Paiement à la main · service comptabilité")}</p>
          }
        </div>
      </div>
    </Panel>);

}
/* ─── BULLETIN ROW ─────────────────────────────────────────────── */
function BulletinRow({
  b,
  delay,
  onOpen




}: {b: BulletinResume;delay: number;onOpen: () => void;}) {
  const periodeLabel = (() => {
    const [y, m] = b.periode.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(appLocale(), {
      month: 'long',
      year: 'numeric'
    });
  })();
  return (
    <button
      onClick={onOpen}
      className="w-full text-start flex items-center gap-3 px-3 py-3 rounded-xl border border-ink-150 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all animate-fade-in"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both'
      }}>
      
      <div
        className="shrink-0 w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-raise"
        style={{
          background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)'
        }}>
        
        <Receipt className="w-5 h-5" strokeWidth={2.4} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold text-ink-900 capitalize">
          {periodeLabel}
        </div>
        <div className="text-[11px] text-ink-500 mt-0.5 flex items-center gap-2 flex-wrap">
          <span>{tt("Brut")}{" "}<span className="font-mono tabular-nums text-ink-700">
              {fmtFcfa(b.salaire_brut)}
            </span>
          </span>
          <span className="text-ink-300">·</span>
          <span>{tt("Cotis")}{" "}<span className="font-mono tabular-nums text-ink-700">
              {fmtFcfa(b.total_cotis_sal)}
            </span>
          </span>
        </div>
      </div>
      <div className="shrink-0 text-end">
        <div className="text-base font-black text-ink-900 tabular-nums">
          {fmtFcfa(b.net_a_payer)}
        </div>
        <div className="mt-1">
          <StatutBadge statut={b.statut} />
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-ink-400 shrink-0" />
    </button>);

}
function StatutBadge({ statut }: {statut: string;}) {
  const map: Record<
    string,
    {
      label: string;
      tone: any;
    }> =
  {
    brouillon: {
      label: tt("Brouillon"),
      tone: 'neutral'
    },
    valide_rh: {
      label: tt("Validé RH"),
      tone: 'accent'
    },
    valide_compta: {
      label: tt("Validé Compta"),
      tone: 'accent'
    },
    paye: {
      label: tt("Payé"),
      tone: 'success'
    }
  };
  const m = map[statut] || {
    label: statut,
    tone: 'neutral'
  };
  return <Badge label={m.label} tone={m.tone} />;
}
function statutLabel(s: string): string {
  return (
    {
      brouillon: 'Brouillon',
      valide_rh: 'Validé RH',
      valide_compta: 'Validé Compta',
      paye: 'Payé'
    }[s] || s);

}
/* ─── DRAWER DÉTAIL ────────────────────────────────────────────── */
function BulletinDrawer({
  bulletinId,
  onClose



}: {bulletinId: string;onClose: () => void;}) {
  const api = useApi();
  const [b, setB] = useState<BulletinDetail | null>(null);
  useEffect(() => {
    let alive = true;
    api(`/bulletins/${bulletinId}`).
    then((data: any) => {
      if (alive) setB(data);
    }).
    catch(() => {});
    return () => {
      alive = false;
    };
  }, [api, bulletinId]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const handleDownload = async () => {
    try {
      const res: Response = await api(`/bulletins/${bulletinId}/excel`, {
        raw: true
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cd = res.headers?.get('content-disposition') || '';
      const match = cd.match(/filename="?([^"]+)"?/);
      a.download = match ? match[1] : `bulletin-${bulletinId}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };
  const periodeLabel = b ?
  (() => {
    const [y, m] = b.periode.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString(appLocale(), {
      month: 'long',
      year: 'numeric'
    });
  })() :
  '';
  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-fade-in">
      <div
        className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
        onClick={onClose} />
      
      <div className="relative w-full max-w-2xl h-full bg-paper-plain overflow-y-auto shadow-raise-lg animate-slide-in-l">
        {/* HEADER STICKY */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-ink-200/70 px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[.16em] text-ink-500 font-bold">{tt("Bulletin de paie")}</p>
            <h2 className="text-lg font-black text-ink-900 capitalize">
              {periodeLabel || '…'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg bg-ink-900 hover:bg-ink-800 text-white text-xs font-bold transition shadow-raise">
              
              <Download className="w-4 h-4" />{" "}{tt("Télécharger")}</button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-ink-100 hover:bg-ink-200 text-ink-700 flex items-center justify-center transition"
              aria-label={tt("Fermer")}>
              
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!b ?
        <div className="p-6 space-y-4">
            <Skeleton height="h-32" />
            <Skeleton height="h-48" />
            <Skeleton height="h-48" />
          </div> :

        <div className="p-6 space-y-5">
            {/* NET HERO */}
            <div
            className="relative overflow-hidden rounded-2xl p-6 text-white shadow-raise"
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)'
            }}>
            
              <div className="pointer-events-none absolute -top-12 -end-12 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[.14em] text-white/70 font-bold">{tt("Net à payer")}</p>
                  <p className="mt-2 text-4xl font-black tracking-tight tabular-nums">
                    {fmtFcfa(b.net_a_payer)}
                  </p>
                  <p className="mt-2 text-xs text-white/80">{tt("{{jours_travailles}}j travaillés · {{toFixed}}% présence", { jours_travailles: b.jours_travailles, toFixed: b.taux_presence_pct.toFixed(0) })}</p>
                </div>
                <StatutBadge statut={b.statut} />
              </div>
            </div>

            {/* TEMPS DE TRAVAIL */}
            <Section
            title={tt("Temps de travail")}
            icon={<Clock className="w-4 h-4" />}>
            
              <KV label={tt("Jours ouvrés")} value={b.jours_ouvres_theoriques} />
              <KV label={tt("Jours travaillés")} value={b.jours_travailles} />
              <KV label={tt("Jours d'absence")} value={b.jours_absence} />
              <KV label={tt("Jours de congé")} value={b.jours_conge_pris} />
              <KV
              label={tt("Heures normales")}
              value={`${b.heures_normales.toFixed(1)}h`} />
            
              {b.heures_sup_25 > 0 &&
            <KV
              label={tt("Heures sup. +25%")}
              value={`${b.heures_sup_25.toFixed(1)}h`}
              highlight />

            }
              {b.heures_sup_50 > 0 &&
            <KV
              label={tt("Heures sup. +50%")}
              value={`${b.heures_sup_50.toFixed(1)}h`}
              highlight />

            }
              {b.total_retards_min > 0 &&
            <KV
              label={tt("Retards cumulés")}
              value={`${b.total_retards_min} min`} />

            }
            </Section>

            {/* BRUT */}
            <Section
            title={tt("Calcul du brut")}
            icon={<TrendingUp className="w-4 h-4" />}>
            
              <KV
              label={tt("Salaire de base")}
              value={fmtFcfa(b.salaire_base)}
              mono />
            
              {b.prime_hs_25 > 0 &&
            <KV
              label={tt("Prime HS +25%")}
              value={fmtFcfa(b.prime_hs_25)}
              mono
              positive />

            }
              {b.prime_hs_50 > 0 &&
            <KV
              label={tt("Prime HS +50%")}
              value={fmtFcfa(b.prime_hs_50)}
              mono
              positive />

            }
              {b.retenue_retards > 0 &&
            <KV
              label={tt("Retenue retards")}
              value={`- ${fmtFcfa(b.retenue_retards)}`}
              mono
              negative />

            }
              {b.regles_appliquees.
            filter((r) => !r.code.startsWith('PRIME_HS')).
            map((r) =>
            <KV
              key={r.code}
              label={r.libelle}
              value={fmtFcfa(r.montant)}
              mono
              positive={!r.code.includes('RETENUE')}
              small />

            )}
              <div className="h-px bg-ink-200 my-2" />
              <KV
              label={tt("Salaire brut")}
              value={fmtFcfa(b.salaire_brut)}
              mono
              bold />
            
            </Section>

            {/* COTISATIONS */}
            <Section
            title={tt("Cotisations salariales")}
            icon={<Shield className="w-4 h-4" />}>
            
              <KV
              label={tt("IPRES tranche A")}
              value={`- ${fmtFcfa(b.cotis_ipres_a_sal)}`}
              mono
              negative />
            
              {b.cotis_ipres_b_sal > 0 &&
            <KV
              label={tt("IPRES tranche B")}
              value={`- ${fmtFcfa(b.cotis_ipres_b_sal)}`}
              mono
              negative />

            }
              {b.cotis_css_sal > 0 &&
            <KV
              label={tt("CSS")}
              value={`- ${fmtFcfa(b.cotis_css_sal)}`}
              mono
              negative />

            }
              <KV label={tt("TRIMF")} value={`- ${fmtFcfa(b.trimf)}`} mono negative />
              <KV
              label={tt("Impôt sur le revenu")}
              value={`- ${fmtFcfa(b.ir)}`}
              mono
              negative />
            
              <div className="h-px bg-ink-200 my-2" />
              <KV
              label={tt("Total cotisations")}
              value={`- ${fmtFcfa(b.total_cotis_sal)}`}
              mono
              bold
              negative />
            
            </Section>

            {/* ÉLÉMENTS MANUELS / RETENUES */}
            {(b.avances_deduites > 0 || b.autres_retenues > 0) &&
          <Section
            title={tt("Retenues exceptionnelles")}
            icon={<AlertCircle className="w-4 h-4" />}>
            
                {b.avances_deduites > 0 &&
            <KV
              label={tt("Avances déduites")}
              value={`- ${fmtFcfa(b.avances_deduites)}`}
              mono
              negative />

            }
                {b.autres_retenues > 0 &&
            <KV
              label={tt("Autres retenues")}
              value={`- ${fmtFcfa(b.autres_retenues)}`}
              mono
              negative />

            }
              </Section>
          }

            {/* RÈGLES REJETÉES */}
            {b.regles_rejetees?.length > 0 &&
          <Section
            title={tt("Primes non accordées")}
            icon={<AlertCircle className="w-4 h-4" />}>
            
                <div className="space-y-2">
                  {b.regles_rejetees.map((r) =>
              <div
                key={r.code}
                className="flex items-start gap-2 text-xs p-2 rounded-lg bg-ink-50">
                
                      <X className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-semibold text-ink-900">
                          {r.libelle}
                        </div>
                        <div className="text-ink-500 mt-0.5">{r.motif}</div>
                      </div>
                    </div>
              )}
                </div>
              </Section>
          }

            {/* INFO PATRONALE */}
            <details className="rounded-xl border border-ink-200 bg-white">
              <summary className="cursor-pointer px-4 py-3 text-xs font-bold text-ink-700 uppercase tracking-wider flex items-center justify-between hover:bg-ink-50 rounded-xl">{tt("Cotisations patronales (info)")}<ChevronDown className="w-4 h-4" />
              </summary>
              <div className="px-4 pb-3 space-y-1">
                <KV
                label={tt("IPRES patronale A")}
                value={fmtFcfa(b.cotis_ipres_a_pat)}
                mono
                small />
              
                {b.cotis_ipres_b_pat > 0 &&
              <KV
                label={tt("IPRES patronale B")}
                value={fmtFcfa(b.cotis_ipres_b_pat)}
                mono
                small />

              }
                <KV
                label={tt("CSS patronale")}
                value={fmtFcfa(b.cotis_css_pat)}
                mono
                small />
              
                <KV
                label={tt("Total patronal")}
                value={fmtFcfa(b.total_cotis_pat)}
                mono
                small
                bold />
              
              </div>
            </details>

            {/* DATE PAIEMENT */}
            {b.date_paiement &&
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span className="text-sm font-semibold text-emerald-900">{tt("Payé le {{fmtD}}", { fmtD: fmtD(b.date_paiement) })}</span>
              </div>
          }
          </div>
        }
      </div>
    </div>);

}
/* ─── HELPERS UI ───────────────────────────────────────────────── */
function Section({
  title,
  icon,
  children




}: {title: string;icon: React.ReactNode;children: React.ReactNode;}) {
  return (
    <div className="rounded-2xl border border-ink-200/70 bg-white p-4 shadow-raise">
      <div className="flex items-center gap-2 mb-3 pb-2 border-b border-ink-150">
        <div className="text-ink-700">{icon}</div>
        <h3 className="text-xs font-bold text-ink-900 uppercase tracking-[.14em]">
          {title}
        </h3>
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>);

}
function KV({
  label,
  value,
  mono,
  bold,
  positive,
  negative,
  highlight,
  small









}: {label: string;value: React.ReactNode;mono?: boolean;bold?: boolean;positive?: boolean;negative?: boolean;highlight?: boolean;small?: boolean;}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${highlight ? 'bg-accent-50/60 -mx-2 px-2 py-1 rounded-md' : ''}`}>
      
      <span
        className={`${small ? 'text-[11px]' : 'text-xs'} text-ink-600 ${bold ? 'font-bold text-ink-900' : ''}`}>
        
        {label}
      </span>
      <span
        className={`
        ${mono ? 'font-mono tabular-nums' : ''}
        ${small ? 'text-[11px]' : 'text-sm'}
        ${bold ? 'font-black text-ink-900' : 'font-semibold text-ink-800'}
        ${positive ? '!text-emerald-700' : ''}
        ${negative ? '!text-red-700' : ''}
      `}>
        
        {value}
      </span>
    </div>);

}
function fmtD(s?: string | null): string {
  if (!s) return '—';
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString(appLocale(), {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
}