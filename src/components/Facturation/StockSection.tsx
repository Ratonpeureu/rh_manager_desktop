import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Boxes, ClipboardCheck, History, Minus, PackagePlus, Timer, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { ArticleStock, stockConsommation, stockCreerArticle, stockHistorique, stockInventaire, stockListArticles, stockPeremptions, stockPrevision, stockValoriser } from '@/lib/api_routes/compta_api';
import { Async, C, DataTable, Field, Kpi, MoneyTooltip, PALETTE, Panel, Segmented, Tag, fcfa, inputCls, nombre, today, useAsync } from './ui';

const STATUT: Record<string, { tone: 'danger' | 'warn' | 'info' | 'success'; l: string }> = {
  rupture: { tone: 'danger', l: 'Rupture' }, critique: { tone: 'danger', l: 'Critique' }, a_commander: { tone: 'warn', l: 'À commander' }, sous_seuil: { tone: 'info', l: 'Sous seuil' }, ok: { tone: 'success', l: 'OK' },
};
const CATS = ['reactif', 'consommable', 'fourniture', 'marchandise', 'autre'];

export function StockSection() {
  const [cat, setCat] = useState(''); const [alerte, setAlerte] = useState(false);
  const [action, setAction] = useState<'conso' | 'inv' | 'new'>('conso');
  const [histo, setHisto] = useState<ArticleStock | null>(null);
  const arts = useAsync(() => stockListArticles(cat || undefined, alerte), [cat, alerte]);
  const prev = useAsync(() => stockPrevision(), []);
  const per = useAsync(() => stockPeremptions(60), []);
  const all = () => { arts.reload(); prev.reload(); per.reload(); };

  return (
    <div className="space-y-5">
      <Async s={prev}>{(p) => {
        const urgent = p.articles.filter((a) => a.jours_restants != null && a.statut !== 'ok').slice(0, 10).map((a) => ({ n: a.article, j: a.jours_restants, s: a.statut }));
        return (
          <section className="grid grid-cols-1 lg:grid-cols-4 gap-3">
            <Kpi label="Articles à traiter" value={String(p.nb_a_traiter)} icon={AlertTriangle} grad="linear-gradient(135deg,#FCA5A5,#DC2626)" tone={p.nb_a_traiter ? 'danger' : 'success'} />
            <Kpi label="Coût de réappro." value={fcfa(p.cout_total_reappro)} icon={PackagePlus} grad="linear-gradient(135deg,#FFE26B,#F5C518)" />
            <Kpi label="Valeur du stock" value={fcfa((arts.data ?? []).reduce((s, a) => s + a.valeur_stock, 0))} icon={Boxes} grad="linear-gradient(135deg,#93C5FD,#2563EB)" />
            <Panel title="Jours de stock restants" kicker="Articles critiques" icon={Timer} className="lg:row-span-1 !p-3">
              {urgent.length === 0 ? <p className="text-xs text-ink-400 py-4 text-center">Rien d'urgent.</p> : (
                <div className="h-28"><ResponsiveContainer width="100%" height="100%"><BarChart data={urgent} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }}><XAxis type="number" hide /><YAxis type="category" dataKey="n" width={70} tick={{ fontSize: 9 }} tickLine={false} axisLine={false} /><RTooltip />
                  <Bar dataKey="j" name="Jours" radius={[0, 4, 4, 0]}>{urgent.map((d, i) => <Cell key={i} fill={d.s === 'rupture' || d.s === 'critique' ? C.red : C.amber} />)}</Bar></BarChart></ResponsiveContainer></div>
              )}
            </Panel>
          </section>
        );
      }}</Async>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Panel title="Articles en stock" kicker="CMUP & seuils" icon={Boxes} className="xl:col-span-2"
          action={<div className="flex items-center gap-2"><select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} !w-40`}><option value="">Toutes catégories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-600"><input type="checkbox" checked={alerte} onChange={(e) => setAlerte(e.target.checked)} /> Sous seuil</label></div>}>
          <Async s={arts}>{(rows) => (
            <DataTable maxH="420px" rows={rows} empty="Aucun article. Crée le premier avec le panneau de droite." cols={[
              { key: 'code', label: 'Code', mono: true }, { key: 'libelle', label: 'Article', render: (a) => <span className="font-medium">{a.libelle}{a.dangereux && <Tag tone="danger">⚠</Tag>}</span> }, { key: 'categorie', label: 'Catégorie' },
              { key: 'quantite_stock', label: 'Stock', align: 'right', render: (a) => `${nombre(a.quantite_stock)} ${a.unite}` }, { key: 'cmup', label: 'CMUP', money: true }, { key: 'valeur_stock', label: 'Valeur', money: true },
              { key: 'sous_seuil', label: 'État', render: (a) => a.sous_seuil ? <Tag tone="danger">Sous seuil</Tag> : <Tag tone="success">OK</Tag> },
              { key: 'h', label: '', render: (a) => <button title="Historique" onClick={() => setHisto(a)} className="h-7 w-7 inline-flex items-center justify-center rounded hover:bg-ink-100"><History className="h-4 w-4" /></button> },
            ]} />
          )}</Async>
        </Panel>

        <Panel title="Actions" kicker="Mouvements de stock" icon={ClipboardCheck} grad="linear-gradient(135deg,#6EE7B7,#059669)">
          <Segmented value={action} onChange={setAction} options={[{ value: 'conso', label: 'Consommation', icon: Minus }, { value: 'inv', label: 'Inventaire', icon: ClipboardCheck }, { value: 'new', label: 'Nouvel article', icon: PackagePlus }]} />
          <div className="mt-4">
            {action === 'conso' && <ConsoForm arts={arts.data ?? []} onDone={all} />}
            {action === 'inv' && <InvForm arts={arts.data ?? []} onDone={all} />}
            {action === 'new' && <NewForm onDone={all} />}
          </div>
        </Panel>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Panel title="Prévision de réapprovisionnement" kicker="Consommation pondérée (84 j)" icon={Timer}
          action={<Button className="btn-outline" onClick={async () => { try { const r = await stockValoriser(today()); toast.success(r.ecriture ? `Écriture ${r.ecriture} passée` : r.message); } catch (e: any) { toast.error(e?.message ?? 'Erreur'); } }}>Valoriser en comptabilité</Button>}>
          <Async s={prev}>{(p) => <DataTable maxH="360px" rows={p.articles} cols={[
            { key: 'article', label: 'Article' }, { key: 'statut', label: 'Statut', render: (a) => <Tag tone={STATUT[a.statut].tone}>{STATUT[a.statut].l}</Tag> },
            { key: 'jours_restants', label: 'Jours', align: 'right', render: (a) => a.jours_restants ?? '∞' }, { key: 'date_rupture_estimee', label: 'Rupture estimée', render: (a) => a.date_rupture_estimee ?? '—' },
            { key: 'quantite_a_commander', label: 'À commander', align: 'right', render: (a) => nombre(a.quantite_a_commander) }, { key: 'cout_estime_commande', label: 'Coût', money: true },
          ]} />}</Async>
        </Panel>
        <Panel title="Péremptions (60 jours)" kicker="FEFO — premier périmé, premier sorti" icon={AlertTriangle} grad="linear-gradient(135deg,#FDE68A,#F59E0B)">
          <Async s={per}>{(rows) => <DataTable maxH="360px" rows={rows} empty="Aucun lot proche de la péremption." cols={[
            { key: 'article', label: 'Article' }, { key: 'lot', label: 'Lot', mono: true }, { key: 'peremption', label: 'Péremption' }, { key: 'quantite', label: 'Qté', align: 'right', render: (r) => nombre(r.quantite, 3) },
            { key: 'valeur', label: 'Valeur', money: true }, { key: 'perime', label: '', render: (r) => r.perime ? <Tag tone="danger">Périmé</Tag> : <Tag tone="warn">Bientôt</Tag> },
          ]} />}</Async>
        </Panel>
      </section>

      {histo && <HistoModal art={histo} onClose={() => setHisto(null)} />}
    </div>
  );
}

function ConsoForm({ arts, onDone }: { arts: ArticleStock[]; onDone: () => void }) {
  const [f, setF] = useState({ article_id: '', quantite: 0, date: today(), motif: '', destination: '', lot: '' });
  const submit = async (e: React.FormEvent) => { e.preventDefault(); try { const r = await stockConsommation({ ...f, lot: f.lot || undefined }); toast.success(`${r.consomme} consommé(s) — reste ${r.stock_restant}`); setF({ ...f, quantite: 0, motif: '' }); onDone(); } catch (er: any) { toast.error(er?.message ?? 'Erreur'); } };
  return <form onSubmit={submit} className="space-y-3">
    <Field label="Article"><select value={f.article_id} onChange={(e) => setF({ ...f, article_id: e.target.value })} className={inputCls} required><option value="">—</option>{arts.map((a) => <option key={a.id} value={a.id}>{a.libelle} ({nombre(a.quantite_stock)} {a.unite})</option>)}</select></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Quantité"><input type="number" step="any" min={0} value={f.quantite || ''} onChange={(e) => setF({ ...f, quantite: Number(e.target.value) })} className={inputCls} required /></Field><Field label="Date"><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={inputCls} /></Field></div>
    <Field label="Destination (service / manip)"><input value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} className={inputCls} /></Field>
    <Field label="Lot (vide = FEFO automatique)"><input value={f.lot} onChange={(e) => setF({ ...f, lot: e.target.value })} className={inputCls} /></Field>
    <Field label="Motif"><input value={f.motif} onChange={(e) => setF({ ...f, motif: e.target.value })} className={inputCls} /></Field>
    <Button type="submit" className="btn-accent w-full">Enregistrer la consommation</Button></form>;
}
function InvForm({ arts, onDone }: { arts: ArticleStock[]; onDone: () => void }) {
  const [id, setId] = useState(''); const [q, setQ] = useState(0); const [m, setM] = useState('Inventaire physique');
  const cur = arts.find((a) => a.id === id);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); try { const r = await stockInventaire({ article_id: id, quantite_reelle: q, motif: m }); toast.success(`Écart ${nombre(r.ecart)} — stock ${nombre(r.stock)}`); onDone(); } catch (er: any) { toast.error(er?.message ?? 'Erreur'); } };
  return <form onSubmit={submit} className="space-y-3">
    <Field label="Article"><select value={id} onChange={(e) => setId(e.target.value)} className={inputCls} required><option value="">—</option>{arts.map((a) => <option key={a.id} value={a.id}>{a.libelle}</option>)}</select></Field>
    {cur && <Tag tone="info">Théorique : {nombre(cur.quantite_stock)} {cur.unite}</Tag>}
    <Field label="Quantité réelle comptée"><input type="number" step="any" min={0} value={q || ''} onChange={(e) => setQ(Number(e.target.value))} className={inputCls} required /></Field>
    <Field label="Motif"><input value={m} onChange={(e) => setM(e.target.value)} className={inputCls} /></Field>
    <Button type="submit" className="btn-accent w-full">Ajuster le stock</Button></form>;
}
function NewForm({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState<any>({ code: '', libelle: '', categorie: 'consommable', unite: 'unite', compte_achat: '604000', compte_stock: '322000', seuil_alerte: 0, delai_appro_jours: 7, stock_securite_jours: 3, conservation: '', dangereux: false });
  const submit = async (e: React.FormEvent) => { e.preventDefault(); try { await stockCreerArticle({ ...f, conservation: f.conservation || undefined }); toast.success('Article créé'); setF({ ...f, code: '', libelle: '' }); onDone(); } catch (er: any) { toast.error(er?.message ?? 'Erreur'); } };
  return <form onSubmit={submit} className="space-y-3">
    <div className="grid grid-cols-2 gap-3"><Field label="Code"><input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} className={inputCls} required /></Field><Field label="Unité"><input value={f.unite} onChange={(e) => setF({ ...f, unite: e.target.value })} className={inputCls} /></Field></div>
    <Field label="Libellé"><input value={f.libelle} onChange={(e) => setF({ ...f, libelle: e.target.value })} className={inputCls} required /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Catégorie"><select value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value })} className={inputCls}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field><Field label="Seuil d'alerte"><input type="number" min={0} step="any" value={f.seuil_alerte} onChange={(e) => setF({ ...f, seuil_alerte: Number(e.target.value) })} className={inputCls} /></Field></div>
    <div className="grid grid-cols-2 gap-3"><Field label="Délai d'appro. (j)"><input type="number" min={0} value={f.delai_appro_jours} onChange={(e) => setF({ ...f, delai_appro_jours: Number(e.target.value) })} className={inputCls} /></Field><Field label="Stock de sécurité (j)"><input type="number" min={0} value={f.stock_securite_jours} onChange={(e) => setF({ ...f, stock_securite_jours: Number(e.target.value) })} className={inputCls} /></Field></div>
    <Field label="Conservation"><input value={f.conservation} onChange={(e) => setF({ ...f, conservation: e.target.value })} className={inputCls} placeholder="ex: 2-8 °C" /></Field>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.dangereux} onChange={(e) => setF({ ...f, dangereux: e.target.checked })} /> Produit dangereux</label>
    <Button type="submit" className="btn-accent w-full">Créer l'article</Button></form>;
}
function HistoModal({ art, onClose }: { art: ArticleStock; onClose: () => void }) {
  const st = useAsync(() => stockHistorique(art.id), [art.id]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-ink-900/50" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-5 py-3 flex items-center justify-between"><h3 className="font-display text-lg">Mouvements — {art.libelle}</h3><button onClick={onClose}><X className="h-4 w-4" /></button></div>
        <div className="p-5"><Async s={st}>{(rows) => <DataTable rows={rows} cols={[{ key: 'date_mouvement', label: 'Date' }, { key: 'type_mouvement', label: 'Type' }, { key: 'quantite', label: 'Qté', align: 'right', render: (r) => <span className={r.quantite < 0 ? 'text-danger' : 'text-emerald-700'}>{nombre(r.quantite, 3)}</span> },
          { key: 'valeur', label: 'Valeur', money: true }, { key: 'solde_apres', label: 'Solde', align: 'right', render: (r) => nombre(r.solde_apres, 3) }, { key: 'lot', label: 'Lot' }, { key: 'motif', label: 'Motif' }]} />}</Async></div>
      </div></div>
  );
}