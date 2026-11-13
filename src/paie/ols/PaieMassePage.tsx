import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, PiggyBank, RefreshCw, TrendingUp, Wallet,
  Receipt, Building2, Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { getMasseSalariale } from '@/lib/api_routes/pai_api';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function currentPeriode() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F';
}

function formatNum(n: any) {
  if (n === null || n === undefined) return '—';
  return new Intl.NumberFormat(appLocale()).format(Number(n));
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */

export default function PaieMassePage() {
  const [periode, setPeriode] = useState(currentPeriode());
  const [loading, setLoading] = useState(true);
  const [data, setData]       = useState<any>(null);

  const refresh = useCallback(async () => {
    if (!periode.trim()) return;
    setLoading(true);
    try {
      const r = await getMasseSalariale(periode);
      setData(r);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [periode]);

  useEffect(() => { refresh(); }, [refresh]);

  // Lecture défensive — la forme exacte vient du backend
  const totalBrut       = data?.total_brut ?? data?.brut ?? data?.salaire_brut_total;
  const totalNet        = data?.total_net  ?? data?.net  ?? data?.net_a_payer_total;
  const totalCotisSal   = data?.total_cotis_sal ?? data?.cotis_sal;
  const totalCotisPat   = data?.total_cotis_pat ?? data?.cotis_pat;
  const totalCoutEmp    = data?.total_cout_employeur ?? data?.cout_employeur ?? (Number(totalBrut || 0) + Number(totalCotisPat || 0));
  const totalPrimes     = data?.total_primes ?? data?.primes_total;
  const totalIndemnites = data?.total_indemnites ?? data?.indemnites_total;
  const totalIR         = data?.total_ir ?? data?.ir;
  const totalTrimf      = data?.total_trimf ?? data?.trimf;
  const totalAvances    = data?.total_avances ?? data?.avances;
  const nbBulletins     = data?.nombre_bulletins ?? data?.count ?? data?.total;
  const nbEmployes      = data?.nombre_employes ?? data?.employes_concernes;
  const byCategorie     = data?.by_categorie ?? data?.par_categorie ?? data?.categories;
  const byDepartement   = data?.by_departement ?? data?.par_departement ?? data?.departements;
  const byStatut        = data?.by_statut ?? data?.par_statut ?? data?.statuts;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">

      <BackLink to="/app/paie" label={tt("Retour au module paie")} />

      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.4) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <PiggyBank className="h-3 w-3 text-accent-600" />{tt("Paie · Vue comptable")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Masse")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">salariale</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Vue agrégée des bulletins de la période sélectionnée. Lecture seule.")}</p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Field label={tt("Période")} className="w-[140px]">
              <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder={tt("AAAA-MM")} />
            </Field>
            <Button onClick={refresh} disabled={loading} className="btn-outline">
              {loading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" strokeWidth={2.6} />}{tt("Actualiser")}</Button>
          </div>
        </div>
      </header>

      {loading ? (
        <LoadingBlock label={tt("Calcul de la masse salariale…")} />
      ) : !data ? (
        <div className="panel py-20 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
            <PiggyBank className="h-6 w-6 text-ink-400" />
          </div>
          <div className="text-sm text-ink-600 font-medium">{tt("Aucune donnée pour {{periode}}", { periode })}</div>
        </div>
      ) : (
        <>
          {/* ═══════ KPI GRANDS ═══════ */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <BigKpi label={tt("Brut total")}      value={formatFcfa(totalBrut)}     tone="ink"     icon={Wallet} />
            <BigKpi label={tt("Net total versé")} value={formatFcfa(totalNet)}      tone="emerald" icon={Banknote2} />
            <BigKpi label={tt("Cotis. patronales")} value={formatFcfa(totalCotisPat)} tone="amber"   icon={Building2} />
            <BigKpi label={tt("Coût employeur")}  value={formatFcfa(totalCoutEmp)}  tone="rose"    icon={TrendingUp} highlight />
          </section>

          {/* ═══════ COMPTEURS ═══════ */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Counter label={tt("Bulletins de la période")} value={formatNum(nbBulletins)} tone="ink" />
            <Counter label={tt("Employés concernés")}      value={formatNum(nbEmployes)}  tone="emerald" />
            <Counter label={tt("Total cotisations sal.")}  value={formatFcfa(totalCotisSal)} tone="amber" />
            <Counter label={tt("Total avances déduites")}  value={formatFcfa(totalAvances)} tone="rose" />
          </section>

          {/* ═══════ DÉTAILS PRIMES / IMPÔTS ═══════ */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3 animate-slide-up">
            <div className="panel p-5">
              <div className="label-micro mb-3">{tt("Composantes brutes")}</div>
              <div className="space-y-2">
                <KVRow label={tt("Total primes imposables")}   value={formatFcfa(totalPrimes)} />
                <KVRow label={tt("Total indemnités exonérées")} value={formatFcfa(totalIndemnites)} />
                <div className="rule-y my-2" />
                <KVRow label={tt("Salaire brut total")} value={formatFcfa(totalBrut)} bold />
              </div>
            </div>
            <div className="panel p-5">
              <div className="label-micro mb-3">{tt("Impôts retenus")}</div>
              <div className="space-y-2">
                <KVRow label={tt("TRIMF total")} value={formatFcfa(totalTrimf)} />
                <KVRow label={tt("IR total")}    value={formatFcfa(totalIR)} />
                <div className="rule-y my-2" />
                <KVRow label={tt("Total cotis. salariales")} value={formatFcfa(totalCotisSal)} bold />
              </div>
            </div>
          </section>

          {/* ═══════ VENTILATION PAR CATÉGORIE ═══════ */}
          {Array.isArray(byCategorie) && byCategorie.length > 0 && (
            <Section title={tt("Ventilation par catégorie de règle")} icon={Receipt}>
              <div className="panel overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>{tt("Catégorie")}</th>
                        <th>{tt("Nombre")}</th>
                        <th>{tt("Total")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byCategorie.map((row: any, i: number) => (
                        <tr key={i}>
                          <td><span className="tag">{row.categorie ?? row.label ?? '—'}</span></td>
                          <td className="num">{formatNum(row.count ?? row.nombre)}</td>
                          <td className="num font-mono font-semibold">{formatFcfa(row.total ?? row.montant)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Section>
          )}

          {/* ═══════ VENTILATION PAR DÉPARTEMENT ═══════ */}
          {Array.isArray(byDepartement) && byDepartement.length > 0 && (
            <Section title={tt("Ventilation par département")} icon={Building2}>
              <div className="panel overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="table-base">
                    <thead>
                      <tr>
                        <th>{tt("Département")}</th>
                        <th>{tt("Employés")}</th>
                        <th>{tt("Brut")}</th>
                        <th>{tt("Net")}</th>
                        <th>{tt("Coût employeur")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byDepartement.map((row: any, i: number) => (
                        <tr key={i}>
                          <td className="font-semibold">{row.departement ?? row.label ?? '—'}</td>
                          <td className="num">{formatNum(row.count ?? row.nombre)}</td>
                          <td className="num font-mono">{formatFcfa(row.brut ?? row.total_brut)}</td>
                          <td className="num font-mono">{formatFcfa(row.net ?? row.total_net)}</td>
                          <td className="num font-mono font-semibold">{formatFcfa(row.cout_employeur ?? row.total_cout)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Section>
          )}

          {/* ═══════ VENTILATION PAR STATUT ═══════ */}
          {Array.isArray(byStatut) && byStatut.length > 0 && (
            <Section title={tt("Statuts du workflow")} icon={Calendar}>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {byStatut.map((row: any, i: number) => (
                  <Counter
                    key={i}
                    label={row.statut ?? row.label ?? '—'}
                    value={formatNum(row.count ?? row.nombre)}
                    tone={
                      (row.statut || '').includes('paye') ? 'emerald' :
                      (row.statut || '').includes('rejet') ? 'rose' :
                      (row.statut || '').includes('valide') ? 'amber' : 'ink'
                    }
                  />
                ))}
              </div>
            </Section>
          )}

          {/* ═══════ DUMP BRUT (au cas où le backend retourne d'autres clés) ═══════ */}
          {/* On affiche tout ce qui n'a pas été reconnu, sans rien filtrer/cacher */}
          <RawExtras data={data} known={[
            'total_brut','brut','salaire_brut_total',
            'total_net','net','net_a_payer_total',
            'total_cotis_sal','cotis_sal',
            'total_cotis_pat','cotis_pat',
            'total_cout_employeur','cout_employeur',
            'total_primes','primes_total',
            'total_indemnites','indemnites_total',
            'total_ir','ir','total_trimf','trimf','total_avances','avances',
            'nombre_bulletins','count','total',
            'nombre_employes','employes_concernes',
            'by_categorie','par_categorie','categories',
            'by_departement','par_departement','departements',
            'by_statut','par_statut','statuts',
            'periode',
          ]} />
        </>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   RAW EXTRAS — affiche les clés non mappées pour ne rien restreindre
   ════════════════════════════════════════════════════════════════════════ */
function RawExtras({ data, known }: { data: any; known: string[] }) {
  const extras = Object.entries(data || {}).filter(([k]) => !known.includes(k));
  if (extras.length === 0) return null;
  return (
    <Section title={tt("Autres données")} icon={TrendingUp}>
      <div className="panel p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {extras.map(([k, v]) => (
            <div key={k}>
              <div className="label-micro">{k}</div>
              <div className="font-mono text-sm font-semibold text-ink-900 break-all">
                {typeof v === 'object' ? JSON.stringify(v) : String(v)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   COMPONENTS
   ════════════════════════════════════════════════════════════════════════ */
function BigKpi({
  label, value, tone, icon: Icon, highlight = false,
}: {
  label: string;
  value: string;
  tone: 'ink' | 'emerald' | 'amber' | 'rose';
  icon: any;
  highlight?: boolean;
}) {
  const tones = {
    ink:     { border: '#D9D6C6', grad: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', text: '#2F2D24' },
    emerald: { border: '#A7F3D0', grad: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', text: '#065F46' },
    amber:   { border: '#FDE68A', grad: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', text: '#92400E' },
    rose:    { border: '#FECACA', grad: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', text: '#991B1B' },
  }[tone];

  return (
    <div
      className="relative panel panel-hover overflow-hidden p-5"
      style={{
        borderColor: highlight ? '#F5C518' : tones.border,
        background: highlight ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</div>
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise shrink-0"
          style={{ background: tones.grad }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.6} />
        </div>
      </div>
      <div
        className="kpi-value text-[32px] md:text-[40px]"
        style={{ color: tones.text }}
      >
        {value}
      </div>
    </div>
  );
}

function Counter({
  label, value, tone,
}: { label: string; value: string | number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
  const tones = {
    ink:     { border: '#D9D6C6', dot: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', text: '#2F2D24' },
    emerald: { border: '#A7F3D0', dot: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', text: '#065F46' },
    amber:   { border: '#FDE68A', dot: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', text: '#92400E' },
    rose:    { border: '#FECACA', dot: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', text: '#991B1B' },
  }[tone];
  return (
    <div className="panel panel-hover px-4 py-3" style={{ borderColor: tones.border }}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="inline-block w-[10px] h-[10px] rounded-[2px]" style={{ background: tones.dot }} />
        <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
      </div>
      <div className="font-mono text-lg font-bold tabular-nums" style={{ color: tones.text }}>{value}</div>
    </div>
  );
}

function Section({
  title, icon: Icon, children,
}: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <section className="animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
          style={{ background: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)' }}
        >
          <Icon className="h-4 w-4 text-ink-900" strokeWidth={2.6} />
        </div>
        <div>
          <div className="label-micro">{tt("Détail")}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{title}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

function KVRow({ label, value, bold = false }: { label: string; value: any; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${bold ? 'font-bold text-ink-900' : 'text-ink-600'}`}>{label}</span>
      <span className={`font-mono tabular-nums ${bold ? 'text-base font-bold text-ink-900' : 'text-sm font-semibold text-ink-800'}`}>
        {value}
      </span>
    </div>
  );
}

function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900 group">
      <span className="h-8 w-8 rounded-md bg-white border border-ink-200 shadow-flat flex items-center justify-center transition-all group-hover:border-ink-300 group-hover:-translate-x-0.5">
        <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
      </span>
      {label}
    </Link>
  );
}

/* Petit alias pour éviter import en double */
function Banknote2(props: any) {
  return <Wallet {...props} />;
}