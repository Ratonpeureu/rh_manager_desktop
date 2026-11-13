import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ReferenceLine, ResponsiveContainer, Sector, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlertCircle, Banknote, Building2, Calculator, Coins, ReceiptText, Search, ShieldAlert, ShoppingCart, TrendingUp, Users, Wallet, Zap, ChevronRight } from 'lucide-react';
import { comptaAnomalies, comptaBalanceAgee, comptaPrevisionTreso, comptaPrevisionVA, comptaTableauBord, Sens } from '@/lib/api_routes/compta_api';
import { facturationReportingGlobal, facturationReportingJournalier, facturationReportingTiers, facturationTiersList, Tiers } from '@/lib/api_routes/facturation_api';
import { Async, C, Kpi, MoneyTooltip, Panel, Segmented, Tag, fcfa, fcfaCompact, inputCls, useAsync, useLiveVersion } from './ui';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const jourCourt = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(appLocale(), { day: '2-digit', month: '2-digit' }); };
const moisCourt = (ym: string) => { const [y, m] = ym.split('-'); const d = new Date(Number(y), Number(m) - 1, 1); return Number.isNaN(d.getTime()) ? ym : d.toLocaleDateString(appLocale(), { month: 'short', year: '2-digit' }); };
const STATUT_COLOR: Record<string, string> = { brouillon: C.amber, validee: C.blue, partiellement_payee: C.violet, payee: C.emerald, annulee: C.red };
const STATUT_LABEL: Record<string, string> = { brouillon: 'Brouillons', validee: 'Validées', partiellement_payee: 'Part. payées', payee: 'Soldées', annulee: 'Annulées' };
const BUCKETS = [['non_echu', 'Non échu', C.emerald], ['0_30', '0-30 j', C.accent], ['31_60', '31-60 j', C.amber], ['61_90', '61-90 j', '#EA580C'], ['plus_90', '> 90 j', C.red]] as const;

export function DashboardSection() {
  const [sens, setSens] = useState<Sens>('vente');
  const [nbJours, setNbJours] = useState(30);
  const g = useAsync(() => facturationReportingGlobal(sens), [sens]);
  const d = useAsync(() => facturationReportingJournalier(nbJours, sens), [sens, nbJours]);
  const tb = useAsync(() => comptaTableauBord().catch(() => null), []);
  const va = useAsync(() => comptaPrevisionVA(6).catch(() => null), []);
  const tr = useAsync(() => comptaPrevisionTreso(13).catch(() => null), []);
  const ag = useAsync(() => comptaBalanceAgee(sens).catch(() => null), [sens]);
  const an = useAsync(() => comptaAnomalies(180).catch(() => null), []);
  const ts = useAsync(() => facturationTiersList().catch(() => [] as Tiers[]), []);
  useLiveVersion(() => { g.reload(); d.reload(); tb.reload(); va.reload(); tr.reload(); ag.reload(); an.reload(); });

  const achat = sens === 'achat';
  const G = g.data; const T = tb.data;
  const statutData = useMemo(() => G ? Object.entries(G.statuts).filter(([k, v]) => k !== 'total' && v > 0).map(([k, v]) => ({ key: k, name: STATUT_LABEL[k], value: v as number })) : [], [G]);
  const dailyData = useMemo(() => (d.data ?? []).map((x) => ({ ...x, jour: jourCourt(x.date) })), [d.data]);
  const topTiers = useMemo(() => (G?.top_tiers ?? []).slice(0, 7).map((t) => ({ nom: t.nom || t.tiers_id, total: t.total_facture })), [G]);
  const vaData = useMemo(() => {
    if (!va.data) return [];
    const m = new Map<string, any>();
    (['ventes', 'achats'] as const).forEach((k) => {
      va.data![k].historique.slice(-12).forEach((x) => { const r = m.get(x.mois) ?? { mois: x.mois }; r[`${k}_h`] = x.valeur; m.set(x.mois, r); });
      va.data![k].prevision.points.forEach((x) => { const r = m.get(x.mois!) ?? { mois: x.mois }; r[`${k}_p`] = x.valeur; m.set(x.mois!, r); });
    });
    return [...m.values()].sort((a, b) => a.mois.localeCompare(b.mois)).map((r) => ({ ...r, label: moisCourt(r.mois) }));
  }, [va.data]);
  const trData = useMemo(() => tr.data ? tr.data.base.semaines.map((w, i) => ({ s: w.debut.slice(5), base: w.solde_projete, pess: tr.data!.pessimiste.semaines[i]?.solde_projete })) : [], [tr.data]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="panel p-3 flex items-center justify-between gap-3 flex-wrap">
        <Segmented value={sens} onChange={setSens} options={[{ value: 'vente', label: tt("Ventes / Clients"), icon: TrendingUp }, { value: 'achat', label: tt("Achats / Fournisseurs"), icon: ShoppingCart }]} />
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>{tt("Temps réel")}</span>
      </div>

      {/* KPI facturation */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label={achat ? tt("Total achats TTC") : tt("Total facturé TTC")} value={fcfa(G?.totaux.total_ttc)} icon={ReceiptText} grad="linear-gradient(135deg,#FFE26B,#F5C518)" />
        <Kpi label={achat ? tt("TVA récupérable") : tt("TVA collectée")} value={fcfa(G?.totaux.total_tva_collectee)} icon={Coins} grad="linear-gradient(135deg,#93C5FD,#2563EB)" />
        <Kpi label={achat ? tt("Décaissé") : tt("Encaissé")} value={fcfa(G?.totaux.total_encaisse)} icon={Wallet} grad="linear-gradient(135deg,#6EE7B7,#059669)" />
        <Kpi label={achat ? tt("Reste à payer") : tt("Reste à encaisser")} value={fcfa(G?.totaux.reste_a_encaisser)} icon={AlertCircle} grad="linear-gradient(135deg,#FCA5A5,#DC2626)" tone="danger"
          hint={G && G.en_retard.nb > 0 ? <span className="text-danger font-semibold">{tt("{{nb}} en retard · {{fcfa}}", { nb: G.en_retard.nb, fcfa: fcfa(G.en_retard.montant) })}</span> : undefined} />
      </section>
      {/* KPI comptables */}
      {T && <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label={tt("Trésorerie")} value={fcfa(T.tresorerie)} icon={Banknote} grad="linear-gradient(135deg,#6EE7B7,#059669)" tone={T.tresorerie < 0 ? 'danger' : undefined} />
        <Kpi label={tt("Résultat {{mois}}", { mois: T.mois })} value={fcfa(T.resultat_mois)} icon={Calculator} grad="linear-gradient(135deg,#C4B5FD,#7C3AED)" tone={T.resultat_mois < 0 ? 'danger' : 'success'} hint={T.variation_ca_pct != null ? `CA ${T.variation_ca_pct > 0 ? '+' : ''}${T.variation_ca_pct} % vs mois préc.` : undefined} />
        <Kpi label={tt("Créances clients")} value={fcfa(T.creances_clients)} icon={Users} grad="linear-gradient(135deg,#FFE26B,#F5C518)" hint={T.dso_jours != null ? tt("DSO {{dso_jours}} j", { dso_jours: T.dso_jours }) : undefined} />
        <Kpi label={tt("Dettes fournisseurs")} value={fcfa(T.dettes_fournisseurs)} icon={ShoppingCart} grad="linear-gradient(135deg,#FDE68A,#F59E0B)" hint={T.dpo_jours != null ? tt("DPO {{dpo_jours}} j", { dpo_jours: T.dpo_jours }) : undefined} />
      </section>}

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel title={achat ? tt("Évolution des achats") : tt("Évolution du CA")} kicker="Série journalière" icon={TrendingUp} grad="linear-gradient(135deg,#93C5FD,#2563EB)" className="lg:col-span-2"
          action={<Segmented value={String(nbJours) as any} onChange={(v) => setNbJours(Number(v))} options={[{ value: '30', label: tt("30 j") }, { value: '60', label: tt("60 j") }, { value: '90', label: tt("90 j") }]} />}>
          <div className="h-72"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={dailyData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <defs><linearGradient id="caFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.accent} stopOpacity={0.5} /><stop offset="100%" stopColor={C.accent} stopOpacity={0.02} /></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="jour" tick={{ fontSize: 11 }} interval="preserveStartEnd" tickLine={false} />
            <YAxis yAxisId="l" tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={50} /><YAxis yAxisId="r" orientation="right" allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={28} />
            <RTooltip content={<MoneyTooltip />} />
            <Area yAxisId="l" type="monotone" dataKey="total_ttc" name={achat ? 'Achats (TTC)' : 'CA (TTC)'} stroke={C.accent} strokeWidth={2.5} fill="url(#caFill)" />
            <Line yAxisId="r" type="monotone" dataKey="nb_factures" name="Factures" stroke={C.blue} strokeWidth={2} dot={false} />
          </ComposedChart></ResponsiveContainer></div>
        </Panel>
        <Panel title={tt("Statuts")} kicker="Portefeuille" icon={ReceiptText}><StatutDonut data={statutData} total={G?.statuts.total ?? 0} /></Panel>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel title={tt("Ventes vs achats : réel et prévision")} kicker="6 mois à venir" icon={Zap} grad="linear-gradient(135deg,#FFE26B,#F5C518)">
          {vaData.length === 0 ? <p className="text-sm text-ink-400 py-16 text-center">{tt("Pas encore assez d'écritures pour prévoir.")}</p> : (
            <div className="h-72"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={vaData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} />
              <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={50} /><RTooltip content={<MoneyTooltip />} />
              <Bar dataKey="ventes_h" name="Ventes" fill={C.accent} radius={[4, 4, 0, 0]} barSize={14} /><Bar dataKey="achats_h" name="Achats" fill={C.red} fillOpacity={0.7} radius={[4, 4, 0, 0]} barSize={14} />
              <Line dataKey="ventes_p" name="Ventes (prévu)" stroke={C.accent} strokeWidth={2.5} strokeDasharray="6 4" connectNulls /><Line dataKey="achats_p" name="Achats (prévu)" stroke={C.red} strokeWidth={2.5} strokeDasharray="6 4" connectNulls />
            </ComposedChart></ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title={tt("Trésorerie projetée")} kicker="13 semaines" icon={Banknote} grad="linear-gradient(135deg,#6EE7B7,#059669)" action={tr.data?.alerte ? <Tag tone="danger">{tt("Tension prévue")}</Tag> : <Tag tone="success">{tt("Stable")}</Tag>}>
          {trData.length === 0 ? <p className="text-sm text-ink-400 py-16 text-center">{tt("Aucune donnée de trésorerie.")}</p> : (
            <div className="h-72"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={trData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
              <defs><linearGradient id="trFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.blue} stopOpacity={0.35} /><stop offset="100%" stopColor={C.blue} stopOpacity={0.02} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="s" tick={{ fontSize: 11 }} tickLine={false} />
              <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={55} /><RTooltip content={<MoneyTooltip />} /><ReferenceLine y={0} stroke={C.red} strokeDasharray="4 4" />
              <Area dataKey="base" name="Base" stroke={C.blue} strokeWidth={2.5} fill="url(#trFill)" /><Line dataKey="pess" name="Pessimiste" stroke={C.amber} strokeWidth={2} strokeDasharray="6 4" dot={false} />
            </ComposedChart></ResponsiveContainer></div>
          )}
        </Panel>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel title={achat ? tt("Dettes par ancienneté") : tt("Créances par ancienneté")} kicker="Balance âgée" icon={AlertCircle} grad="linear-gradient(135deg,#FCA5A5,#DC2626)">
          {!ag.data ? <p className="text-sm text-ink-400 py-12 text-center">—</p> : (
            <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={BUCKETS.map(([k, l, c]) => ({ n: l, v: ag.data!.totaux[k], c }))} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="n" tick={{ fontSize: 10 }} tickLine={false} /><YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={45} /><RTooltip content={<MoneyTooltip />} />
              <Bar dataKey="v" name="Encours" radius={[5, 5, 0, 0]}>{BUCKETS.map(([k, , c]) => <Cell key={k} fill={c} />)}</Bar>
            </BarChart></ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title={achat ? tt("Top fournisseurs") : tt("Top clients")} kicker="Volume facturé" icon={Users} grad="linear-gradient(135deg,#6EE7B7,#059669)">
          {topTiers.length === 0 ? <p className="text-sm text-ink-400 py-12 text-center">{tt("Aucun tiers facturé.")}</p> : (
            <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={topTiers} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.grid} horizontal={false} /><XAxis type="number" tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} /><YAxis type="category" dataKey="nom" width={100} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <RTooltip content={<MoneyTooltip />} /><Bar dataKey="total" name="Total" fill={C.accent} radius={[0, 6, 6, 0]} barSize={16} />
            </BarChart></ResponsiveContainer></div>
          )}
        </Panel>
        <Panel title={tt("Anomalies")} kicker="Contrôle automatique" icon={ShieldAlert} grad="linear-gradient(135deg,#FDE68A,#F59E0B)">
          {!an.data || an.data.anomalies.length === 0 ? <p className="text-sm text-emerald-700 py-12 text-center">{tt("✓ Aucune anomalie.")}</p> : (
            <div className="space-y-2 max-h-64 overflow-y-auto pe-1">{an.data.anomalies.slice(0, 8).map((x, i) => (
              <div key={i} className="rounded-md border border-ink-200 px-2.5 py-2"><div className="flex items-center gap-2"><Tag tone={x.gravite === 'haute' ? 'danger' : 'warn'}>{x.gravite}</Tag><span className="text-xs font-semibold truncate">{x.tiers || x.type}</span></div><div className="text-[11px] text-ink-600 mt-1">{x.detail}</div></div>))}
            </div>
          )}
        </Panel>
      </section>

      <FicheTiers tiers={(ts.data ?? []).filter((t) => t.type_tiers === 'mixte' || t.type_tiers === (achat ? 'fournisseur' : 'client'))} sens={sens} />
      {G?.derniere_mise_a_jour && <p className="text-[11px] text-ink-400 text-end">{tt("Dernière mise à jour :")}{" "}{new Date(G.derniere_mise_a_jour).toLocaleString(appLocale())}</p>}
    </div>
  );
}

function StatutDonut({ data, total }: { data: { key: string; name: string; value: number }[]; total: number }) {
  const [idx, setIdx] = useState(0);
  const sum = data.reduce((a, x) => a + x.value, 0);
  if (!data.length) return <div className="h-60 flex items-center justify-center text-sm text-ink-400">{tt("Aucune donnée.")}</div>;
  const act = data[idx] ?? data[0];
  return (
    <div>
      <div className="relative h-56">
        <ResponsiveContainer width="100%" height="100%"><PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3} stroke="none" activeIndex={idx} onMouseEnter={(_, i) => setIdx(i)}
            activeShape={(p: any) => <g><Sector {...p} outerRadius={p.outerRadius + 8} /><Sector cx={p.cx} cy={p.cy} innerRadius={p.outerRadius + 11} outerRadius={p.outerRadius + 14} startAngle={p.startAngle} endAngle={p.endAngle} fill={p.fill} opacity={0.35} /></g>}>
            {data.map((x) => <Cell key={x.key} fill={STATUT_COLOR[x.key]} />)}</Pie>
        </PieChart></ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><div className="font-display text-3xl" style={{ color: STATUT_COLOR[act.key] }}>{sum ? Math.round((act.value / sum) * 100) : 0}%</div><div className="label-micro">{act.name}</div><div className="font-mono text-xs text-ink-500">{act.value} / {total || sum}</div></div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3">{data.map((x, i) => <button key={x.key} onMouseEnter={() => setIdx(i)} className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-start ${i === idx ? 'border-ink-300 bg-ink-50' : 'border-ink-200 bg-white'}`}><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUT_COLOR[x.key] }} /><span className="text-xs font-semibold">{x.name}</span><span className="ms-auto font-mono text-[11px] text-ink-500">{x.value}</span></button>)}</div>
    </div>
  );
}

function FicheTiers({ tiers, sens }: { tiers: Tiers[]; sens: Sens }) {
  const [sel, setSel] = useState(''); const [q, setQ] = useState('');
  const rep = useAsync(() => (sel ? facturationReportingTiers(sel) : Promise.resolve(null)), [sel]);
  const list = tiers.filter((t) => !q || `${t.nom} ${t.ninea ?? ''} ${t.telephone}`.toLowerCase().includes(q.toLowerCase()));
  const cur = tiers.find((t) => t.id === sel);
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Panel title={sens === 'achat' ? tt("Fournisseurs") : tt("Clients")} kicker="Annuaire" icon={Users} grad="linear-gradient(135deg,#C4B5FD,#7C3AED)">
        <div className="relative mb-3"><Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tt("Rechercher…")} className={`${inputCls} ps-8`} /></div>
        <div className="space-y-1.5 max-h-[420px] overflow-y-auto pe-1">
          {list.length === 0 ? <p className="text-sm text-ink-400 py-8 text-center">{tt("Aucun tiers.")}</p> : list.map((t) => (
            <button key={t.id} onClick={() => setSel(t.id)} className={`w-full flex items-center gap-3 rounded-md border px-3 py-2 text-start ${t.id === sel ? 'border-accent-400 bg-accent-50' : 'border-ink-200 bg-white hover:bg-ink-50'}`}>
              <div className="h-8 w-8 rounded-md bg-ink-900 text-accent-400 text-xs font-bold flex items-center justify-center shrink-0">{(t.nom || '?').slice(0, 2).toUpperCase()}</div>
              <div className="min-w-0 flex-1"><div className="text-sm font-medium truncate">{t.nom}</div><div className="label-micro truncate">{t.type_tiers}</div></div><ChevronRight className="h-4 w-4 text-ink-300" />
            </button>))}
        </div>
      </Panel>
      <div className="lg:col-span-2">
        <AnimatePresence mode="wait">
          {!cur ? <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel flex flex-col items-center justify-center gap-3 py-24 text-ink-400"><Building2 className="h-10 w-10" /><p className="text-sm">{tt("Sélectionne un tiers pour voir son historique et son encours.")}</p></motion.div> : (
            <motion.div key={cur.id} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="panel p-5 flex items-center gap-4" style={{ background: 'linear-gradient(135deg,#FFFDF2,#FFF)' }}>
                <div className="h-14 w-14 rounded-lg bg-ink-900 text-accent-400 text-lg font-bold flex items-center justify-center">{(cur.nom || '?').slice(0, 2).toUpperCase()}</div>
                <div className="min-w-0"><div className="label-micro capitalize">{cur.type_tiers}</div><h3 className="font-display text-2xl truncate">{cur.nom}</h3>
                  <div className="text-xs text-ink-500 mt-1">{[cur.ninea && `NINEA ${cur.ninea}`, cur.telephone, cur.email, cur.compte_tiers && `Cpt ${cur.compte_tiers}`].filter(Boolean).join(' · ')}</div></div>
              </div>
              <Async s={rep}>{(r) => !r ? null : (
                <Panel title={tt("Historique & encours")} kicker="Détail tiers" icon={ReceiptText}>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">{[['Facturé', r.total_facture_ttc, ''], ['Réglé', r.total_paye_ttc, 'text-emerald-700'], ['Avoirs', r.total_avoir_ttc, 'text-danger'], ['Solde dû', r.solde_du, 'text-amber-700']].map(([l, v, c]) => <div key={l as string} className="rounded-md border border-ink-200 px-3 py-2.5"><div className="label-micro">{l}</div><div className={`font-mono font-bold ${c}`}>{fcfa(v as number)}</div></div>)}</div>
                  <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={r.par_mois.map((m) => ({ ...m, l: moisCourt(m.mois) }))} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="l" tick={{ fontSize: 11 }} tickLine={false} /><YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={50} /><RTooltip content={<MoneyTooltip />} />
                    <Bar dataKey="total_ttc" name="Facturé" fill={C.blue} radius={[5, 5, 0, 0]} barSize={20} /><Bar dataKey="paye" name="Réglé" fill={C.emerald} radius={[5, 5, 0, 0]} barSize={20} /></BarChart></ResponsiveContainer></div>
                </Panel>)}</Async>
            </motion.div>)}
        </AnimatePresence>
      </div>
    </section>
  );
}