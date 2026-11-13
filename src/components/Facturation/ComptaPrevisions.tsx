import { useMemo, useState } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, LineChart, ShieldAlert, Sparkles } from 'lucide-react';
import { comptaAnomalies, comptaPrevisionTreso, comptaPrevisionVA, PrevVA } from '@/lib/api_routes/compta_api';
import { Async, C, MoneyTooltip, Panel, Segmented, Tag, fcfa, fcfaCompact, useAsync, useLiveVersion } from './ui';
import { tt } from '@/i18n/translate';

function buildVA(va: PrevVA) {
  const m = new Map<string, any>();
  const put = (s: any, pre: string) => {
    (s?.historique || []).slice(-18).forEach((x: any) => { const r = m.get(x.mois) ?? { mois: x.mois }; r[`${pre}_h`] = x.valeur; m.set(x.mois, r); });
    (s?.prevision?.points || []).forEach((x: any) => { const r = m.get(x.mois) ?? { mois: x.mois }; r[`${pre}_p`] = x.valeur; r[`${pre}_b`] = [x.bas, x.haut]; m.set(x.mois, r); });
  };
  put(va.ventes, 'v'); put(va.achats, 'a');
  return [...m.values()].sort((a, b) => a.mois.localeCompare(b.mois));
}
const FIAB: Record<string, 'success' | 'warn' | 'danger'> = { haute: 'success', moyenne: 'warn', faible: 'danger' };

export function PrevisionsView() {
  const [horizon, setHorizon] = useState('6');
  const va = useAsync(() => comptaPrevisionVA(Number(horizon)), [horizon]);
  const tr = useAsync(() => comptaPrevisionTreso(13), []);
  const an = useAsync(() => comptaAnomalies(180), []);
  useLiveVersion(() => { va.reload(); tr.reload(); an.reload(); });

  return (
    <div className="space-y-5">
      <Panel title={tt("Ventes & achats : historique et prévision")} kicker="Séries temporelles" icon={LineChart} grad="linear-gradient(135deg,#93C5FD,#2563EB)"
        action={<Segmented value={horizon} onChange={setHorizon} options={[{ value: '3', label: tt("3 mois") }, { value: '6', label: tt("6 mois") }, { value: '12', label: tt("12 mois") }]} />}>
        <Async s={va}>{(d) => {
          const data = buildVA(d);
          return (
            <>
              <div className="flex gap-2 mb-3 flex-wrap">
                <Tag tone={FIAB[d.ventes.prevision.fiabilite] ?? 'ink'}>{tt("Ventes : fiabilité {{fiabilite}}", { fiabilite: d.ventes.prevision.fiabilite })}{d.ventes.prevision.smape_backtest != null ? tt("(sMAPE {{smape_backtest}} %)", { smape_backtest: d.ventes.prevision.smape_backtest }) : ''}</Tag>
                <Tag tone={FIAB[d.achats.prevision.fiabilite] ?? 'ink'}>{tt("Achats : fiabilité {{fiabilite}}", { fiabilite: d.achats.prevision.fiabilite })}</Tag>
                <Tag tone="ink">{tt("Méthode : {{methode}}", { methode: d.ventes.prevision.methode })}</Tag>
                <Tag tone="info">{tt("Mois en cours : {{fcfa}} ({{round}} % écoulé)", { fcfa: fcfa(d.ventes.mois_en_cours.cumul_a_date), round: Math.round(d.ventes.mois_en_cours.part_du_mois_ecoulee * 100) })}</Tag>
              </div>
              <div className="h-80"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="mois" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={55} /><RTooltip content={<MoneyTooltip />} />
                <Area dataKey="v_b" name="Intervalle ventes" stroke="none" fill={C.accent} fillOpacity={0.18} />
                <Area dataKey="a_b" name="Intervalle achats" stroke="none" fill={C.red} fillOpacity={0.12} />
                <Line dataKey="v_h" name="Ventes (réel)" stroke={C.accent} strokeWidth={2.5} dot={false} connectNulls />
                <Line dataKey="v_p" name="Ventes (prévu)" stroke={C.accent} strokeWidth={2.5} strokeDasharray="6 4" dot={{ r: 3 }} connectNulls />
                <Line dataKey="a_h" name="Achats (réel)" stroke={C.red} strokeWidth={2} dot={false} connectNulls />
                <Line dataKey="a_p" name="Achats (prévu)" stroke={C.red} strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} connectNulls />
              </ComposedChart></ResponsiveContainer></div>
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 mt-4">
                {d.marge_brute_previsionnelle.map((m) => <div key={m.mois} className="rounded-md border border-ink-200 px-2.5 py-2"><div className="label-micro">{m.mois}</div><div className={`font-mono text-sm font-bold ${m.valeur < 0 ? 'text-danger' : 'text-emerald-700'}`}>{fcfa(m.valeur)}</div><div className="text-[10px] text-ink-400">{tt("marge brute prév.")}</div></div>)}
              </div>
            </>
          );
        }}</Async>
      </Panel>

      <Panel title={tt("Trésorerie projetée sur 13 semaines")} kicker="Scénarios base / pessimiste" icon={Sparkles} grad="linear-gradient(135deg,#6EE7B7,#059669)">
        <Async s={tr}>{(t) => {
          const data = t.base.semaines.map((w, i) => ({ s: w.debut.slice(5), base: w.solde_projete, pess: t.pessimiste.semaines[i]?.solde_projete, enc: w.encaissements, dec: -(w.decaissements_factures + w.charges_fixes) }));
          return (
            <>
              {t.alerte && <div className="mb-3 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-danger"><AlertTriangle className="h-4 w-4" />{t.alerte}</div>}
              <div className="flex gap-2 mb-3 flex-wrap"><Tag tone="accent">{tt("Solde actuel : {{fcfa}}", { fcfa: fcfa(t.solde_actuel) })}</Tag><Tag tone="info">{tt("Minimum (base) : {{fcfa}}", { fcfa: fcfa(t.base.solde_minimum) })}</Tag><Tag tone="warn">{tt("Minimum (pessimiste) : {{fcfa}}", { fcfa: fcfa(t.pessimiste.solde_minimum) })}</Tag><Tag tone="ink">{tt("Charges fixes / sem. : {{fcfa}}", { fcfa: fcfa(t.charges_fixes_hebdo_estimees) })}</Tag></div>
              <div className="h-80"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="s" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={55} /><RTooltip content={<MoneyTooltip />} /><ReferenceLine y={0} stroke={C.red} strokeDasharray="4 4" />
                <Bar dataKey="enc" name="Encaissements" stackId="f" fill={C.emerald} fillOpacity={0.65} /><Bar dataKey="dec" name="Décaissements" stackId="f" fill={C.red} fillOpacity={0.55} />
                <Line dataKey="base" name="Solde (base)" stroke={C.blue} strokeWidth={2.5} dot={false} /><Line dataKey="pess" name="Solde (pessimiste)" stroke={C.amber} strokeWidth={2} strokeDasharray="6 4" dot={false} />
              </ComposedChart></ResponsiveContainer></div>
              <details className="mt-3 text-xs text-ink-500"><summary className="cursor-pointer font-semibold">{tt("Hypothèses du modèle")}</summary><ul className="list-disc ps-5 mt-1 space-y-0.5">{t.hypotheses.map((h) => <li key={h}>{h}</li>)}</ul></details>
            </>
          );
        }}</Async>
      </Panel>

      <Panel title={tt("Anomalies détectées")} kicker="Contrôle automatique (180 j)" icon={ShieldAlert} grad="linear-gradient(135deg,#FCA5A5,#DC2626)">
        <Async s={an}>{(a) => a.anomalies.length === 0 ? <p className="text-sm text-ink-500 py-6 text-center">{tt("✓ Aucune anomalie détectée.")}</p> : (
          <div className="space-y-2">
            {a.anomalies.map((x, i) => (
              <div key={i} className="flex items-start gap-3 rounded-md border border-ink-200 bg-white px-3 py-2.5">
                <Tag tone={x.gravite === 'haute' ? 'danger' : 'warn'}>{x.gravite}</Tag>
                <div className="min-w-0"><div className="text-sm font-semibold text-ink-900">{({ doublon_probable: 'Doublon probable', montant_atypique: 'Montant atypique', hausse_prix_fournisseur: 'Hausse de prix fournisseur' } as Record<string, string>)[x.type] ?? x.type}{x.tiers && <span className="text-ink-500 font-normal"> — {x.tiers}</span>}</div><div className="text-xs text-ink-600">{x.detail}</div></div>
              </div>
            ))}
          </div>
        )}</Async>
      </Panel>
    </div>
  );
}