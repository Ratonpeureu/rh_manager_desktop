import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileSpreadsheet, FileText, Filter, Columns3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Loading';
import { exportApercu, ExportApercu, exportCatalogue, exportComptable, ExportDatasetMeta, ExportParams } from '@/lib/api_routes/compta_api';
import type { Tiers } from '@/lib/api_routes/facturation_api';
import { Async, DataTable, Field, Panel, Segmented, Tag, fcfa, inputCls, nombre, periodeAnnee, saveBlob, today, useAsync } from './ui';
import { tt } from '@/i18n/translate';

type FKind = { label: string; kind: 'select' | 'text' | 'bool' | 'tiers' | 'classes' | 'date'; options?: [string, string][] };
const FILTRES: Record<string, FKind> = {
  du: { label: tt("Date de début"), kind: 'date' }, au: { label: tt("Date de fin"), kind: 'date' },
  sens: { label: tt("Sens"), kind: 'select', options: [['vente', 'Ventes'], ['achat', 'Achats']] },
  statut: { label: tt("Statut"), kind: 'select', options: [['brouillon', 'Brouillon'], ['validee', 'Validée'], ['partiellement_payee', 'Partiellement payée'], ['payee', 'Payée'], ['annulee', 'Annulée']] },
  type_document: { label: tt("Type de pièce"), kind: 'select', options: [['FAC', 'Facture vente'], ['AVO', 'Avoir vente'], ['FAF', 'Facture achat'], ['AVF', 'Avoir achat']] },
  tiers_id: { label: tt("Tiers"), kind: 'tiers' }, en_retard: { label: tt("Uniquement les pièces en retard"), kind: 'bool' },
  journal: { label: tt("Journal"), kind: 'select', options: [['VE', 'Ventes'], ['AC', 'Achats'], ['BQ', 'Banque'], ['CA', 'Caisse'], ['OD', 'Op. diverses'], ['AN', 'À-nouveaux']] },
  compte: { label: tt("Compte (numéro ou préfixe)"), kind: 'text' }, classes: { label: tt("Classes de comptes"), kind: 'classes' }, masquer_nuls: { label: tt("Masquer les soldes nuls"), kind: 'bool' },
  categorie: { label: tt("Catégorie"), kind: 'select', options: ['reactif', 'consommable', 'fourniture', 'marchandise', 'autre'].map((c) => [c, c] as [string, string]) },
  alerte_only: { label: tt("Uniquement sous le seuil"), kind: 'bool' },
  mode: { label: tt("Mode de paiement"), kind: 'select', options: [['especes', 'Espèces'], ['virement', 'Virement'], ['cheque', 'Chèque'], ['mobile_money', 'Mobile money']] },
};

export function ExportSection({ tiers }: { tiers: Tiers[] }) {
  const cat = useAsync(() => exportCatalogue(), []);
  const [key, setKey] = useState('factures');
  const [format, setFormat] = useState<'xlsx' | 'pdf'>('xlsx');
  const [orientation, setOrientation] = useState('auto');
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, any>>({ ...periodeAnnee(), sens: 'vente', classes: [] });
  const [cols, setCols] = useState<string[] | null>(null);
  const [apercu, setApercu] = useState<ExportApercu | null>(null);
  const [loading, setLoading] = useState(false); const [err, setErr] = useState<string | null>(null); const [dl, setDl] = useState(false);

  const meta: ExportDatasetMeta | undefined = cat.data?.datasets.find((d) => d.key === key);
  useEffect(() => { setCols(null); setEnabled({}); }, [key]);

  const params = useMemo<ExportParams>(() => {
    const p: ExportParams = { dataset: key };
    meta?.filtres.forEach((f) => {
      if (!enabled[f]) return;
      const v = values[f];
      if (FILTRES[f]?.kind === 'bool') p[f] = true;
      else if (FILTRES[f]?.kind === 'classes') { if (v?.length) p[f] = v.join(','); }
      else if (v !== '' && v != null) p[f] = v;
    });
    if (cols && cols.length) p.colonnes = cols.join(',');
    return p;
  }, [key, meta, enabled, values, cols]);

  useEffect(() => {
    if (!meta) return; setLoading(true); setErr(null);
    const t = setTimeout(() => exportApercu(params).then(setApercu).catch((e) => { setApercu(null); setErr(e?.message ?? 'Erreur'); }).finally(() => setLoading(false)), 400);
    return () => clearTimeout(t);
  }, [params, meta]);

  const telecharger = async () => {
    setDl(true);
    try { const { blob, filename } = await exportComptable(params, format, orientation); saveBlob(blob, filename); toast.success(tt("{{toUpperCase}} généré", { toUpperCase: format.toUpperCase() })); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur export")); } finally { setDl(false); }
  };
  const setV = (k: string, v: any) => { setValues((s) => ({ ...s, [k]: v })); setEnabled((s) => ({ ...s, [k]: true })); };

  const renderFiltre = (f: string) => {
    const spec = FILTRES[f]; if (!spec) return null; const on = !!enabled[f];
    return (
      <div key={f} className={`rounded-md border px-3 py-2.5 transition-colors ${on ? 'border-accent-400 bg-accent-50/40' : 'border-ink-200 bg-white'}`}>
        <label className="flex items-center gap-2 text-sm font-semibold text-ink-800 cursor-pointer"><input type="checkbox" checked={on} onChange={(e) => setEnabled((s) => ({ ...s, [f]: e.target.checked }))} />{spec.label}</label>
        <div className={`mt-2 ${on ? '' : 'opacity-40 pointer-events-none'}`}>
          {spec.kind === 'date' && <input type="date" value={values[f] ?? today()} onChange={(e) => setV(f, e.target.value)} className={inputCls} />}
          {spec.kind === 'text' && <input value={values[f] ?? ''} onChange={(e) => setV(f, e.target.value.trim())} className={`${inputCls} font-mono`} placeholder="ex: 411" />}
          {spec.kind === 'select' && <select value={values[f] ?? ''} onChange={(e) => setV(f, e.target.value)} className={inputCls}><option value="">—</option>{spec.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
          {spec.kind === 'tiers' && <select value={values[f] ?? ''} onChange={(e) => setV(f, e.target.value)} className={inputCls}><option value="">—</option>{tiers.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>}
          {spec.kind === 'classes' && <div className="flex gap-1 flex-wrap">{[1, 2, 3, 4, 5, 6, 7, 8].map((c) => { const s = (values.classes as string[]).includes(String(c)); return <button key={c} type="button" onClick={() => setV('classes', s ? values.classes.filter((x: string) => x !== String(c)) : [...values.classes, String(c)])} className={`h-8 w-8 rounded-md border text-xs font-bold ${s ? 'bg-accent-200 border-accent-400' : 'bg-white border-ink-200'}`}>{c}</button>; })}</div>}
          {spec.kind === 'bool' && <span className="text-xs text-ink-500">{tt("Filtre actif.")}</span>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <Panel title={tt("Export comptable adaptatif")} kicker="Excel ou PDF — filtres et colonnes à la carte" icon={Download} grad="linear-gradient(135deg,#6EE7B7,#059669)">
        <Async s={cat}>{(c) => (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2">
            {c.datasets.map((d) => (
              <button key={d.key} onClick={() => setKey(d.key)} className={`text-start rounded-md border px-3 py-2.5 transition-all ${key === d.key ? 'border-accent-400 bg-accent-50 shadow-flat' : 'border-ink-200 bg-white hover:bg-ink-50'}`}>
                <div className="text-sm font-semibold text-ink-900">{d.label}</div><div className="text-[11px] text-ink-500 line-clamp-2">{d.description}</div>
              </button>
            ))}
          </div>
        )}</Async>
      </Panel>

      {meta && (
        <section className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-5 items-start">
          <div className="space-y-5">
            <Panel title={tt("Filtres")} kicker="Cochez pour appliquer" icon={Filter}><div className="space-y-2">{meta.filtres.map(renderFiltre)}</div></Panel>
            <Panel title={tt("Colonnes")} kicker={cols ? `${cols.length} sélectionnée(s)` : 'Toutes'} icon={Columns3} grad="linear-gradient(135deg,#C4B5FD,#7C3AED)"
              action={<button className="text-xs font-semibold text-ink-600 hover:text-ink-900" onClick={() => setCols(null)}>{tt("Tout sélectionner")}</button>}>
              <div className="flex flex-wrap gap-1.5">
                {meta.colonnes.map((c) => { const sel = !cols || cols.includes(c.key); return (
                  <button key={c.key} type="button" onClick={() => { const base = cols ?? meta.colonnes.map((x) => x.key); const n = base.includes(c.key) ? base.filter((k) => k !== c.key) : [...base, c.key]; setCols(n.length === meta.colonnes.length ? null : n); }}
                    className={`h-8 rounded-md border px-2.5 text-xs font-semibold ${sel ? 'bg-accent-100 border-accent-300 text-ink-900' : 'bg-white border-ink-200 text-ink-400 line-through'}`}>{c.label}</button>); })}
              </div>
            </Panel>
            <Panel title={tt("Format")} kicker="Sortie" icon={FileText} grad="linear-gradient(135deg,#93C5FD,#2563EB)">
              <div className="space-y-3">
                <Segmented value={format} onChange={setFormat} options={[{ value: 'xlsx', label: tt("Excel (.xlsx)"), icon: FileSpreadsheet }, { value: 'pdf', label: tt("PDF"), icon: FileText }]} />
                {format === 'pdf' && <Field label={tt("Orientation")}><select value={orientation} onChange={(e) => setOrientation(e.target.value)} className={inputCls}><option value="auto">{tt("Automatique")}</option><option value="portrait">{tt("Portrait")}</option><option value="paysage">{tt("Paysage")}</option></select></Field>}
                <Button onClick={telecharger} disabled={dl || !!err} className="btn-accent w-full">{dl ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}{" "}{tt("Télécharger")}{" "}{format === 'xlsx' ? tt("l'Excel") : tt("le PDF")}</Button>
                {format === 'xlsx' && <p className="text-[11px] text-ink-500">{tt("Les totaux Excel sont des formules")}{" "}<code>SUM</code>{" "}{tt("vivantes ; les filtres automatiques sont activés.")}</p>}
              </div>
            </Panel>
          </div>

          <Panel title={tt("Aperçu en direct")} kicker={apercu ? apercu.subtitle || 'Sans filtre' : 'Chargement'} icon={FileText}
            action={apercu && <div className="flex gap-2"><Tag tone="info">{tt("{{total_rows}} ligne(s)", { total_rows: apercu.total_rows })}</Tag>{apercu.rows.length < apercu.total_rows && <Tag tone="ink">{tt("60 premières affichées")}</Tag>}</div>}>
            {loading && !apercu ? <div className="py-16 text-center text-ink-400"><Spinner className="h-5 w-5 mx-auto" /></div>
              : err ? <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">{err}</div>
              : apercu && (
                <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: loading ? 0.5 : 1 }}>
                  <DataTable maxH="640px" rows={apercu.rows} empty="Aucune ligne pour ces filtres."
                    cols={apercu.columns.map((c) => ({ key: c.key, label: c.label, align: ['money', 'num', 'int'].includes(c.type) ? 'right' : 'left', mono: c.type === 'money',
                      render: (r: any) => c.type === 'money' ? fcfa(r[c.key]) : c.type === 'num' ? nombre(r[c.key]) : (r[c.key] === '' || r[c.key] == null ? '—' : r[c.key]) }))}
                    footer={Object.keys(apercu.totals).length ? Object.fromEntries(Object.entries(apercu.totals).map(([k, v]) => [k, fcfa(v)])) : undefined} />
                </motion.div>
              )}
          </Panel>
        </section>
      )}
    </div>
  );
}