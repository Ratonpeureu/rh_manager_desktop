import { useState } from 'react';
import { Bar, BarChart, Cell, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Clock4, FileBarChart, Percent, TrendingUp, Wallet } from 'lucide-react';
import { Bucket, comptaBalanceAgee, comptaBilan, comptaCompteResultat, comptaFlux, comptaTva, Sens } from '@/lib/api_routes/compta_api';
import { Async, C, DataTable, Kpi, KvList, MoneyTooltip, PALETTE, Panel, PeriodeBar, Segmented, Tag, fcfa, fcfaCompact, humanize, periodeAnnee, today, useAsync, useLiveVersion } from './ui';
import { tt } from '@/i18n/translate';

export function EtatsView() {
  const [p, setP] = useState(periodeAnnee());
  const st = useAsync(() => Promise.all([comptaCompteResultat(p.du, p.au), comptaBilan(p.au), comptaFlux(p.du, p.au), comptaTva(p.du, p.au)]), [p.du, p.au]);
  useLiveVersion(st.reload);
  return (
    <div className="space-y-5">
      <div className="panel p-4"><PeriodeBar value={p} onChange={setP} /></div>
      <Async s={st}>{([cr, bilan, flux, tva]) => {
        const sig = [
          { n: "Chiffre d'affaires", v: cr.produits.chiffre_affaires }, { n: 'Valeur ajoutée', v: cr.sig.valeur_ajoutee }, { n: 'EBE', v: cr.sig.excedent_brut_exploitation },
          { n: 'Résultat expl.', v: cr.sig.resultat_exploitation }, { n: 'Résultat net', v: cr.resultat_net },
        ];
        const charges = Object.entries(cr.charges).filter(([, v]) => v > 0).map(([k, v]) => ({ name: humanize(k), value: v }));
        const fl = Object.entries(flux.flux).map(([k, v]) => ({ n: humanize(k), v }));
        return (
          <>
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Kpi label={tt("Chiffre d'affaires")} value={fcfa(cr.produits.chiffre_affaires)} icon={TrendingUp} grad="linear-gradient(135deg,#FFE26B,#F5C518)" />
              <Kpi label={tt("EBE")} value={fcfa(cr.sig.excedent_brut_exploitation)} icon={FileBarChart} grad="linear-gradient(135deg,#93C5FD,#2563EB)" hint={cr.taux_marge_ebe_pct != null ? tt("{{taux_marge_ebe_pct}} % du CA", { taux_marge_ebe_pct: cr.taux_marge_ebe_pct }) : undefined} />
              <Kpi label={tt("Résultat d'exploitation")} value={fcfa(cr.sig.resultat_exploitation)} icon={Percent} grad="linear-gradient(135deg,#C4B5FD,#7C3AED)" tone={cr.sig.resultat_exploitation < 0 ? 'danger' : undefined} />
              <Kpi label={tt("Résultat net")} value={fcfa(cr.resultat_net)} icon={Wallet} grad="linear-gradient(135deg,#6EE7B7,#059669)" tone={cr.resultat_net < 0 ? 'danger' : 'success'} />
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Panel title={tt("Soldes intermédiaires de gestion")} kicker="Compte de résultat" icon={FileBarChart} className="lg:col-span-2">
                <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={sig} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="n" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={55} /><RTooltip content={<MoneyTooltip />} />
                  <Bar dataKey="v" name="Montant" radius={[6, 6, 0, 0]} barSize={46}>{sig.map((d, i) => <Cell key={i} fill={d.v < 0 ? C.red : PALETTE[i % PALETTE.length]} />)}</Bar>
                </BarChart></ResponsiveContainer></div>
              </Panel>
              <Panel title={tt("Structure des charges")} kicker="Répartition" icon={Percent} grad="linear-gradient(135deg,#FCA5A5,#DC2626)">
                {charges.length === 0 ? <p className="text-sm text-ink-400 py-12 text-center">{tt("Aucune charge.")}</p> : (
                  <div className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart>
                    <Pie data={charges} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">{charges.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Pie>
                    <RTooltip content={<MoneyTooltip />} />
                  </PieChart></ResponsiveContainer></div>
                )}
              </Panel>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Panel title={tt("Produits")} kicker="Détail">{<KvList items={Object.entries(cr.produits)} />}</Panel>
              <Panel title={tt("Charges")} kicker="Détail"><KvList items={Object.entries(cr.charges)} /></Panel>
              <Panel title={tt("SIG")} kicker="Détail"><KvList items={Object.entries(cr.sig)} total={cr.resultat_net} totalLabel="Résultat net" /></Panel>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Panel title={tt("Bilan simplifié")} kicker={`Au ${bilan.au}`} icon={Wallet} grad="linear-gradient(135deg,#93C5FD,#2563EB)"
                action={<Tag tone={bilan.equilibre ? 'success' : 'danger'}>{bilan.equilibre ? tt("✓ Équilibré") : tt("Écart {{fcfa}}", { fcfa: fcfa(bilan.ecart) })}</Tag>}>
                <div className="grid grid-cols-2 gap-6">
                  <div><div className="label-micro mb-2">{tt("Actif")}</div><KvList items={Object.entries(bilan.actif)} total={bilan.total_actif} totalLabel="Total actif" /></div>
                  <div><div className="label-micro mb-2">{tt("Passif")}</div><KvList items={Object.entries(bilan.passif)} total={bilan.total_passif} totalLabel="Total passif" /></div>
                </div>
              </Panel>
              <Panel title={tt("Flux de trésorerie")} kicker="Méthode directe" icon={TrendingUp} grad="linear-gradient(135deg,#6EE7B7,#059669)">
                <div className="flex gap-2 mb-3 flex-wrap"><Tag tone="ink">{tt("Début : {{fcfa}}", { fcfa: fcfa(flux.solde_debut) })}</Tag><Tag tone={flux.variation >= 0 ? 'success' : 'danger'}>{tt("Variation : {{fcfa}}", { fcfa: fcfa(flux.variation) })}</Tag><Tag tone="accent">{tt("Fin : {{fcfa}}", { fcfa: fcfa(flux.solde_fin) })}</Tag></div>
                <div className="h-60"><ResponsiveContainer width="100%" height="100%"><BarChart data={fl} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.grid} horizontal={false} /><XAxis type="number" tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis type="category" dataKey="n" width={150} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /><RTooltip content={<MoneyTooltip />} />
                  <Bar dataKey="v" name="Flux" radius={[0, 6, 6, 0]} barSize={16}>{fl.map((d, i) => <Cell key={i} fill={d.v < 0 ? C.red : C.emerald} />)}</Bar>
                </BarChart></ResponsiveContainer></div>
              </Panel>
            </section>

            <Panel title={tt("TVA de la période")} kicker="Fiscalité" icon={Percent} grad="linear-gradient(135deg,#FDE68A,#F59E0B)">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[['TVA collectée', tva.tva_collectee, 'text-ink-900'], ['TVA récupérable', tva.tva_recuperable, 'text-ink-900'], ['TVA à décaisser', tva.tva_a_decaisser, 'text-danger'], ['Crédit de TVA', tva.credit_de_tva, 'text-emerald-700']].map(([l, v, c]) => (
                  <div key={l as string} className="rounded-md border border-ink-200 bg-white px-3 py-3"><div className="label-micro mb-1">{l}</div><div className={`font-mono text-lg font-bold tabular-nums ${c}`}>{fcfa(v as number)}</div></div>
                ))}
              </div>
            </Panel>
          </>
        );
      }}</Async>
    </div>
  );
}

const BUCKETS: { k: Bucket; l: string; c: string }[] = [
  { k: 'non_echu', l: tt("Non échu"), c: C.emerald }, { k: '0_30', l: '0-30 j', c: C.accent }, { k: '31_60', l: '31-60 j', c: C.amber }, { k: '61_90', l: '61-90 j', c: '#EA580C' }, { k: 'plus_90', l: tt("> 90 j"), c: C.red },
];

export function BalanceAgeeView() {
  const [sens, setSens] = useState<Sens>('vente');
  const [au, setAu] = useState(today());
  const st = useAsync(() => comptaBalanceAgee(sens, au), [sens, au]);
  useLiveVersion(st.reload);
  return (
    <Panel title={sens === 'vente' ? tt("Créances clients par ancienneté") : tt("Dettes fournisseurs par ancienneté")} kicker="Balance âgée" icon={Clock4} grad="linear-gradient(135deg,#FCA5A5,#DC2626)"
      action={<div className="flex items-center gap-3"><input type="date" value={au} onChange={(e) => setAu(e.target.value)} className="h-9 rounded-md border border-ink-200 px-2 text-sm" />
        <Segmented value={sens} onChange={setSens} options={[{ value: 'vente', label: tt("Clients") }, { value: 'achat', label: tt("Fournisseurs") }]} /></div>}>
      <Async s={st}>{(b) => {
        const top = b.tiers.slice(0, 10);
        const tot = BUCKETS.map((x) => ({ n: x.l, v: b.totaux[x.k], c: x.c }));
        return (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
              {BUCKETS.map((x) => <div key={x.k} className="rounded-md border border-ink-200 bg-white px-3 py-2.5" style={{ borderLeft: `4px solid ${x.c}` }}><div className="label-micro">{x.l}</div><div className="font-mono font-bold tabular-nums">{fcfa(b.totaux[x.k])}</div></div>)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
              <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={tot} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="n" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={50} /><RTooltip content={<MoneyTooltip />} />
                <Bar dataKey="v" name="Encours" radius={[6, 6, 0, 0]}>{tot.map((d, i) => <Cell key={i} fill={d.c} />)}</Bar>
              </BarChart></ResponsiveContainer></div>
              <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={top} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} horizontal={false} /><XAxis type="number" tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis type="category" dataKey="nom" width={110} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /><RTooltip content={<MoneyTooltip />} />
                {BUCKETS.map((x) => <Bar key={x.k} dataKey={x.k} name={x.l} stackId="a" fill={x.c} />)}
              </BarChart></ResponsiveContainer></div>
            </div>
            <DataTable cols={[{ key: 'nom', label: tt("Tiers") }, ...BUCKETS.map((x) => ({ key: x.k, label: x.l, money: true })), { key: 'total', label: tt("Total"), money: true }]}
              rows={b.tiers} footer={{ non_echu: fcfa(b.totaux.non_echu), '0_30': fcfa(b.totaux['0_30']), '31_60': fcfa(b.totaux['31_60']), '61_90': fcfa(b.totaux['61_90']), plus_90: fcfa(b.totaux.plus_90), total: fcfa(b.totaux.total) }} />
          </>
        );
      }}</Async>
    </Panel>
  );
}