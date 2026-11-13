import { useMemo, useState } from 'react';
import { Landmark, Lock, PenLine, Plus, Receipt, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { comptaAddCompte, comptaCloturer, comptaDepense, comptaEcriture, comptaInit, comptaRejouer, PlanCompte } from '@/lib/api_routes/compta_api';
import { Field, Panel, Segmented, Tag, fcfa, inputCls, today, DataTable } from './ui';
import { tt } from '@/i18n/translate';

export function SaisieView({ plan, onChanged }: { plan: PlanCompte[]; onChanged: () => void }) {
  const [tab, setTab] = useState<'ecriture' | 'depense' | 'plan' | 'admin'>('ecriture');
  return (
    <div className="space-y-4">
      <Segmented value={tab} onChange={setTab} options={[{ value: 'ecriture', label: tt("Écriture manuelle"), icon: PenLine }, { value: 'depense', label: tt("Dépense directe"), icon: Receipt }, { value: 'plan', label: tt("Plan comptable"), icon: Landmark }, { value: 'admin', label: tt("Administration"), icon: Lock }]} />
      {tab === 'ecriture' && <EcritureForm plan={plan} />}
      {tab === 'depense' && <DepenseForm plan={plan} />}
      {tab === 'plan' && <PlanView plan={plan} onChanged={onChanged} />}
      {tab === 'admin' && <AdminPane onChanged={onChanged} />}
    </div>
  );
}

const Datalist = ({ plan }: { plan: PlanCompte[] }) => <datalist id="plan-saisie">{plan.map((c) => <option key={c.numero} value={c.numero}>{c.libelle}</option>)}</datalist>;

function EcritureForm({ plan }: { plan: PlanCompte[] }) {
  const vide = () => ({ compte: '', debit: 0, credit: 0, libelle: '' });
  const [journal, setJournal] = useState('OD'); const [date, setDate] = useState(today()); const [libelle, setLibelle] = useState(''); const [piece, setPiece] = useState('');
  const [lignes, setLignes] = useState([vide(), vide()]); const [saving, setSaving] = useState(false);
  const td = useMemo(() => lignes.reduce((s, l) => s + (Number(l.debit) || 0), 0), [lignes]);
  const tc = useMemo(() => lignes.reduce((s, l) => s + (Number(l.credit) || 0), 0), [lignes]);
  const ok = Math.abs(td - tc) < 0.01 && td > 0;
  const upd = (i: number, p: Partial<ReturnType<typeof vide>>) => setLignes((a) => a.map((l, k) => (k === i ? { ...l, ...p } : l)));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!ok) return toast.error(tt("Écriture déséquilibrée")); setSaving(true);
    try { await comptaEcriture({ journal, date, libelle, numero_piece: piece || undefined, lignes: lignes.filter((l) => l.compte && (l.debit || l.credit)).map((l) => ({ ...l, debit: Number(l.debit) || 0, credit: Number(l.credit) || 0 })) });
      toast.success(tt("Écriture enregistrée")); setLignes([vide(), vide()]); setLibelle(''); setPiece(''); } catch (er: any) { toast.error(er?.message ?? tt("Erreur")); } finally { setSaving(false); }
  };
  return (
    <Panel title={tt("Écriture manuelle")} kicker="Opérations diverses, banque, caisse, à-nouveaux" icon={PenLine}>
      <Datalist plan={plan} />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Field label={tt("Journal")}><select value={journal} onChange={(e) => setJournal(e.target.value)} className={inputCls}>{['OD', 'BQ', 'CA', 'AN'].map((j) => <option key={j}>{j}</option>)}</select></Field>
          <Field label={tt("Date")}><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} required /></Field>
          <Field label={tt("Libellé")} className="lg:col-span-1"><input value={libelle} onChange={(e) => setLibelle(e.target.value)} className={inputCls} required /></Field>
          <Field label={tt("N° pièce")}><input value={piece} onChange={(e) => setPiece(e.target.value)} className={inputCls} /></Field>
        </div>
        <div className="overflow-x-auto rounded-md border border-ink-200"><table className="w-full text-sm"><thead><tr className="bg-ink-50 text-start text-xs text-ink-600"><th className="px-2 py-2">{tt("Compte")}</th><th className="px-2 py-2">{tt("Libellé")}</th><th className="px-2 py-2 w-36">{tt("Débit")}</th><th className="px-2 py-2 w-36">{tt("Crédit")}</th><th className="w-10" /></tr></thead><tbody>
          {lignes.map((l, i) => <tr key={i} className="border-t border-ink-100">
            <td className="px-2 py-1.5"><input list="plan-saisie" value={l.compte} onChange={(e) => upd(i, { compte: e.target.value })} className={`${inputCls} font-mono`} /></td>
            <td className="px-2 py-1.5"><input value={l.libelle} onChange={(e) => upd(i, { libelle: e.target.value })} className={inputCls} /></td>
            <td className="px-2 py-1.5"><input type="number" step="any" min={0} value={l.debit || ''} onChange={(e) => upd(i, { debit: Number(e.target.value), credit: 0 })} className={`${inputCls} text-end`} /></td>
            <td className="px-2 py-1.5"><input type="number" step="any" min={0} value={l.credit || ''} onChange={(e) => upd(i, { credit: Number(e.target.value), debit: 0 })} className={`${inputCls} text-end`} /></td>
            <td className="px-2">{lignes.length > 2 && <button type="button" onClick={() => setLignes((a) => a.filter((_, k) => k !== i))} className="text-ink-400 hover:text-danger"><Trash2 className="h-4 w-4" /></button>}</td></tr>)}
        </tbody></table></div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <button type="button" onClick={() => setLignes((a) => [...a, vide()])} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-ink-900"><Plus className="h-3 w-3" />{" "}{tt("Ajouter une ligne")}</button>
          <div className="flex items-center gap-2"><Tag tone="info">{tt("Débit {{fcfa}}", { fcfa: fcfa(td) })}</Tag><Tag tone="info">{tt("Crédit {{fcfa}}", { fcfa: fcfa(tc) })}</Tag><Tag tone={ok ? 'success' : 'danger'}>{ok ? tt("✓ Équilibrée") : tt("Écart {{fcfa}}", { fcfa: fcfa(td - tc) })}</Tag>
            <Button type="submit" disabled={!ok || saving} className="btn-accent">{tt("Enregistrer")}</Button></div>
        </div>
      </form>
    </Panel>
  );
}

function DepenseForm({ plan }: { plan: PlanCompte[] }) {
  const [f, setF] = useState({ date_depense: today(), libelle: '', categorie: 'autre', compte_charge: '605000', montant_ht: 0, taux_tva: 0, mode_paiement: 'especes', compte_tresorerie: '', justificatif: '' });
  const [saving, setSaving] = useState(false);
  const tva = (f.montant_ht * f.taux_tva) / 100;
  const set = (p: Partial<typeof f>) => setF((s) => ({ ...s, ...p }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try { await comptaDepense({ ...f, compte_tresorerie: f.compte_tresorerie || undefined, justificatif: f.justificatif || undefined }); toast.success(tt("Dépense comptabilisée")); set({ libelle: '', montant_ht: 0, justificatif: '' }); }
    catch (er: any) { toast.error(er?.message ?? tt("Erreur")); } finally { setSaving(false); }
  };
  return (
    <Panel title={tt("Dépense directe")} kicker="Charge payée sans facture (loyer, frais bancaires, déplacement…)" icon={Receipt} grad="linear-gradient(135deg,#FCA5A5,#DC2626)">
      <datalist id="plan-charges">{plan.filter((c) => c.numero[0] === '6').map((c) => <option key={c.numero} value={c.numero}>{c.libelle}</option>)}</datalist>
      <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Field label={tt("Date")}><input type="date" value={f.date_depense} onChange={(e) => set({ date_depense: e.target.value })} className={inputCls} required /></Field>
        <Field label={tt("Libellé")} className="sm:col-span-2"><input value={f.libelle} onChange={(e) => set({ libelle: e.target.value })} className={inputCls} required /></Field>
        <Field label={tt("Catégorie")}><input value={f.categorie} onChange={(e) => set({ categorie: e.target.value })} className={inputCls} /></Field>
        <Field label={tt("Compte de charge")}><input list="plan-charges" value={f.compte_charge} onChange={(e) => set({ compte_charge: e.target.value })} className={`${inputCls} font-mono`} /></Field>
        <Field label={tt("Justificatif")}><input value={f.justificatif} onChange={(e) => set({ justificatif: e.target.value })} className={inputCls} placeholder={tt("N° reçu…")} /></Field>
        <Field label={tt("Montant HT")}><input type="number" min={0} step="any" value={f.montant_ht || ''} onChange={(e) => set({ montant_ht: Number(e.target.value) })} className={`${inputCls} text-end`} required /></Field>
        <Field label={tt("TVA %")}><select value={f.taux_tva} onChange={(e) => set({ taux_tva: Number(e.target.value) })} className={inputCls}><option value={0}>0 %</option><option value={10}>10 %</option><option value={18}>18 %</option></select></Field>
        <Field label={tt("Mode de paiement")}><select value={f.mode_paiement} onChange={(e) => set({ mode_paiement: e.target.value })} className={inputCls}>{[['especes', 'Espèces'], ['virement', 'Virement'], ['cheque', 'Chèque'], ['mobile_money', 'Mobile money']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label={tt("Compte de trésorerie (optionnel)")}><input value={f.compte_tresorerie} onChange={(e) => set({ compte_tresorerie: e.target.value })} className={`${inputCls} font-mono`} placeholder={tt("auto selon le mode")} /></Field>
        <div className="sm:col-span-2 flex items-center gap-2"><Tag tone="info">{tt("TVA {{fcfa}}", { fcfa: fcfa(tva) })}</Tag><Tag tone="accent">{tt("TTC {{fcfa}}", { fcfa: fcfa(f.montant_ht + tva) })}</Tag></div>
        <div className="flex items-end justify-end"><Button type="submit" disabled={saving} className="btn-accent">{tt("Comptabiliser")}</Button></div>
      </form>
    </Panel>
  );
}

function PlanView({ plan, onChanged }: { plan: PlanCompte[]; onChanged: () => void }) {
  const [q, setQ] = useState(''); const [num, setNum] = useState(''); const [lib, setLib] = useState('');
  const rows = plan.filter((c) => !q || `${c.numero} ${c.libelle}`.toLowerCase().includes(q.toLowerCase()));
  const add = async (e: React.FormEvent) => { e.preventDefault(); try { await comptaAddCompte(num, lib); toast.success(tt("Compte créé")); setNum(''); setLib(''); onChanged(); } catch (er: any) { toast.error(er?.message ?? tt("Erreur")); } };
  return (
    <Panel title={tt("Plan comptable SYSCOHADA")} kicker={`${plan.length} comptes`} icon={Landmark} grad="linear-gradient(135deg,#C4B5FD,#7C3AED)">
      <form onSubmit={add} className="flex items-end gap-3 flex-wrap mb-4">
        <Field label={tt("Numéro")}><input value={num} onChange={(e) => setNum(e.target.value)} className={`${inputCls} font-mono w-36`} required /></Field>
        <Field label={tt("Libellé")} className="flex-1 min-w-[200px]"><input value={lib} onChange={(e) => setLib(e.target.value)} className={inputCls} required /></Field>
        <Button type="submit" className="btn-outline"><Plus className="h-4 w-4" />{" "}{tt("Ajouter")}</Button>
        <Field label={tt("Rechercher")}><input value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} w-52`} /></Field>
      </form>
      <DataTable cols={[{ key: 'numero', label: tt("Compte"), mono: true }, { key: 'libelle', label: tt("Libellé") }]} rows={rows} maxH="460px" />
    </Panel>
  );
}

function AdminPane({ onChanged }: { onChanged: () => void }) {
  const [annee, setAnnee] = useState(new Date().getFullYear()); const [busy, setBusy] = useState('');
  const run = async (k: string, fn: () => Promise<any>, ok: (r: any) => string) => { setBusy(k); try { const r = await fn(); toast.success(ok(r)); onChanged(); } catch (e: any) { toast.error(e?.message ?? tt("Erreur")); } finally { setBusy(''); } };
  return (
    <Panel title={tt("Administration comptable")} kicker="Initialisation, reprise d'historique, clôture" icon={Lock} grad="linear-gradient(135deg,#FDE68A,#F59E0B)">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-md border border-ink-200 p-4 space-y-2"><div className="font-semibold text-sm">{tt("1. Initialiser")}</div><p className="text-xs text-ink-500">{tt("Crée le plan SYSCOHADA, les journaux et l'exercice en cours (idempotent).")}</p>
          <Button disabled={!!busy} onClick={() => run('init', comptaInit, (r) => `${r.comptes_crees} compte(s), ${r.journaux_crees} journal(aux) créés`)} className="btn-outline">{tt("Initialiser")}</Button></div>
        <div className="rounded-md border border-ink-200 p-4 space-y-2"><div className="font-semibold text-sm">{tt("2. Comptabiliser l'historique")}</div><p className="text-xs text-ink-500">{tt("Génère les écritures des factures déjà validées / payées qui n'en ont pas.")}</p>
          <Button disabled={!!busy} onClick={() => run('rej', comptaRejouer, (r) => `${r.comptabilisees} facture(s) comptabilisée(s)${r.erreurs?.length ? `, ${r.erreurs.length} erreur(s)` : ''}`)} className="btn-outline">{tt("Rejouer")}</Button></div>
        <div className="rounded-md border border-red-200 bg-red-50/40 p-4 space-y-2"><div className="font-semibold text-sm text-danger">{tt("3. Clôturer un exercice")}</div><p className="text-xs text-ink-500">{tt("Irréversible : plus aucune écriture possible sur l'année.")}</p>
          <div className="flex gap-2"><input type="number" value={annee} onChange={(e) => setAnnee(Number(e.target.value))} className={`${inputCls} w-28`} />
            <Button disabled={!!busy} onClick={() => confirm(tt("Clôturer définitivement l'exercice {{annee}} ?", { annee })) && run('clo', () => comptaCloturer(annee), (r) => `Exercice ${r.annee} clôturé — résultat ${fcfa(r.resultat_net)}`)} className="btn-outline">{tt("Clôturer")}</Button></div></div>
      </div>
    </Panel>
  );
}