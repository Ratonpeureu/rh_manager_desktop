import { Fragment, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { BookOpen, ChevronDown, ChevronRight, RotateCcw, Scale, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { comptaBalance, comptaContrepasser, comptaGrandLivre, comptaJournal, PlanCompte } from '@/lib/api_routes/compta_api';
import type { Tiers } from '@/lib/api_routes/facturation_api';
import { Async, C, DataTable, Field, MoneyTooltip, Panel, PeriodeBar, Segmented, Tag, fcfa, fcfaCompact, inputCls, periodeAnnee, useAsync, useLiveVersion } from './ui';
import { tt } from '@/i18n/translate';

const JOURNAUX = [{ value: 'VE', label: tt("Ventes") }, { value: 'AC', label: tt("Achats") }, { value: 'BQ', label: tt("Banque") }, { value: 'CA', label: tt("Caisse") }, { value: 'OD', label: tt("Op. diverses") }, { value: 'AN', label: tt("À-nouveaux") }];

export function JournalView({ tiers }: { tiers: Tiers[] }) {
  const [journal, setJournal] = useState('VE');
  const [p, setP] = useState(periodeAnnee());
  const [open, setOpen] = useState<string | null>(null);
  const st = useAsync(() => comptaJournal(journal, p.du, p.au), [journal, p.du, p.au]);
  useLiveVersion(st.reload);
  const noms = useMemo(() => Object.fromEntries(tiers.map((t) => [t.id, t.nom])), [tiers]);

  const contre = async (id: string, num: string) => {
    if (!confirm(tt("Contrepasser l'écriture {{num}} ? Une écriture inverse sera créée.", { num }))) return;
    try { await comptaContrepasser(id); toast.success(tt("Écriture contrepassée")); st.reload(); } catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
  };

  return (
    <Panel title={tt("Livre-journal")} kicker="Écritures par journal" icon={BookOpen} grad="linear-gradient(135deg, #93C5FD 0%, #2563EB 100%)">
      <div className="flex items-end gap-4 flex-wrap mb-4">
        <Segmented value={journal} onChange={setJournal} options={JOURNAUX} />
        <PeriodeBar value={p} onChange={setP} />
      </div>
      <Async s={st}>{(j) => (
        <>
          <div className="flex gap-2 mb-3 flex-wrap">
            <Tag tone="info">{tt("{{length}} écriture(s)", { length: j.ecritures.length })}</Tag>
            <Tag tone="accent">{tt("Débit : {{fcfa}}", { fcfa: fcfa(j.total_debit) })}</Tag><Tag tone="accent">{tt("Crédit : {{fcfa}}", { fcfa: fcfa(j.total_credit) })}</Tag>
          </div>
          {j.ecritures.length === 0 ? <DataTable cols={[]} rows={[]} empty="Aucune écriture sur la période." /> : (
            <div className="overflow-auto rounded-md border border-ink-200 max-h-[560px]">
              <table className="w-full text-sm border-separate border-spacing-0">
                <thead className="sticky top-0 z-10"><tr className="bg-ink-50 text-xs uppercase tracking-wide text-ink-500">
                  {['', 'N°', 'Date', 'Pièce', 'Libellé', 'Statut', 'Débit', 'Crédit', ''].map((h, i) => <th key={i} className={`px-3 py-2 border-b border-ink-200 ${i >= 6 && i <= 7 ? 'text-end' : 'text-start'}`}>{h}</th>)}
                </tr></thead>
                <tbody>
                  {j.ecritures.map((e) => (
                    <Fragment key={e.id}>
                      <tr className="hover:bg-accent-50/40 cursor-pointer" onClick={() => setOpen(open === e.id ? null : e.id)}>
                        <td className="px-3 py-2 border-b border-ink-100">{open === e.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</td>
                        <td className="px-3 py-2 border-b border-ink-100 font-mono">{e.ecriture}</td>
                        <td className="px-3 py-2 border-b border-ink-100">{e.date}</td>
                        <td className="px-3 py-2 border-b border-ink-100">{e.piece || '—'}</td>
                        <td className="px-3 py-2 border-b border-ink-100">{e.libelle}</td>
                        <td className="px-3 py-2 border-b border-ink-100">{e.statut === 'validee' ? <Tag tone="success">{tt("Validée")}</Tag> : <Tag tone="danger">{tt("Contrepassée")}</Tag>}</td>
                        <td className="px-3 py-2 border-b border-ink-100 text-end font-mono">{fcfa(e.total_debit)}</td>
                        <td className="px-3 py-2 border-b border-ink-100 text-end font-mono">{fcfa(e.total_credit)}</td>
                        <td className="px-3 py-2 border-b border-ink-100 text-end">
                          {e.statut === 'validee' && <button title={tt("Contrepasser")} onClick={(ev) => { ev.stopPropagation(); contre(e.id, e.ecriture); }} className="h-7 w-7 inline-flex items-center justify-center rounded hover:bg-red-50 text-ink-500 hover:text-danger"><RotateCcw className="h-3.5 w-3.5" /></button>}
                        </td>
                      </tr>
                      {open === e.id && (
                        <tr><td colSpan={9} className="bg-ink-50/60 px-6 py-3 border-b border-ink-100">
                          <table className="w-full text-xs"><tbody>
                            {e.lignes.map((l, i) => (
                              <tr key={i}>
                                <td className="py-1 font-mono w-24">{l.compte}</td><td className="py-1">{l.libelle}</td>
                                <td className="py-1 text-ink-500">{l.tiers_id ? noms[l.tiers_id] ?? '' : ''}</td>
                                <td className="py-1 text-end font-mono w-32">{l.debit ? fcfa(l.debit) : ''}</td>
                                <td className="py-1 text-end font-mono w-32">{l.credit ? fcfa(l.credit) : ''}</td>
                              </tr>
                            ))}
                          </tbody></table>
                        </td></tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}</Async>
    </Panel>
  );
}

export function GrandLivreView({ tiers, plan }: { tiers: Tiers[]; plan: PlanCompte[] }) {
  const [compte, setCompte] = useState('411000');
  const [tiersId, setTiersId] = useState('');
  const [p, setP] = useState(periodeAnnee());
  const st = useAsync(() => comptaGrandLivre(compte, p.du, p.au, tiersId || undefined), [compte, tiersId, p.du, p.au]);
  useLiveVersion(st.reload);
  return (
    <Panel title={tt("Grand livre")} kicker="Mouvements d'un compte" icon={Search} grad="linear-gradient(135deg, #C4B5FD 0%, #7C3AED 100%)">
      <div className="flex items-end gap-3 flex-wrap mb-3">
        <Field label={tt("Compte")} className="w-56">
          <input list="plan-comptes" value={compte} onChange={(e) => setCompte(e.target.value.trim())} className={`${inputCls} font-mono`} />
          <datalist id="plan-comptes">{plan.map((c) => <option key={c.numero} value={c.numero}>{c.libelle}</option>)}</datalist>
        </Field>
        <Field label={tt("Tiers (auxiliaire)")} className="w-56">
          <select value={tiersId} onChange={(e) => setTiersId(e.target.value)} className={inputCls}><option value="">{tt("Tous")}</option>{tiers.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}</select>
        </Field>
        <PeriodeBar value={p} onChange={setP} />
      </div>
      <div className="flex gap-1.5 mb-4 flex-wrap">
        {[['571000', 'Caisse'], ['521000', 'Banque'], ['521100', 'Mobile money'], ['411000', 'Clients'], ['401000', 'Fournisseurs'], ['443100', 'TVA facturée'], ['445200', 'TVA récupérable']].map(([n, l]) => (
          <button key={n} onClick={() => setCompte(n)} className={`h-8 rounded-md border px-2.5 text-xs font-semibold ${compte === n ? 'border-accent-400 bg-accent-100' : 'border-ink-200 bg-white hover:bg-ink-50'}`}>{l}</button>
        ))}
      </div>
      <Async s={st}>{(g) => (
        <>
          <div className="flex gap-2 mb-3 flex-wrap">
            <Tag tone="info">{g.compte} — {g.libelle || tt("Compte")}</Tag><Tag tone="ink">{tt("Report : {{fcfa}}", { fcfa: fcfa(g.report_a_nouveau) })}</Tag>
            <Tag tone="accent">{tt("Solde final : {{fcfa}}", { fcfa: fcfa(g.solde_final) })}</Tag>
          </div>
          <DataTable cols={[
            { key: 'date', label: tt("Date") }, { key: 'ecriture', label: tt("Écriture"), mono: true }, { key: 'piece', label: tt("Pièce") }, { key: 'journal', label: tt("Jnl") },
            { key: 'libelle', label: tt("Libellé") }, { key: 'debit', label: tt("Débit"), money: true }, { key: 'credit', label: tt("Crédit"), money: true }, { key: 'solde', label: tt("Solde"), money: true },
          ]} rows={g.lignes} footer={{ debit: fcfa(g.total_debit), credit: fcfa(g.total_credit), solde: fcfa(g.solde_final) }} empty="Aucun mouvement sur la période." />
        </>
      )}</Async>
    </Panel>
  );
}

export function BalanceView() {
  const [p, setP] = useState(periodeAnnee());
  const [classe, setClasse] = useState('');
  const [masquer, setMasquer] = useState(true);
  const st = useAsync(() => comptaBalance(p.du, p.au), [p.du, p.au]);
  useLiveVersion(st.reload);
  return (
    <Panel title={tt("Balance générale")} kicker="Soldes de tous les comptes" icon={Scale} grad="linear-gradient(135deg, #6EE7B7 0%, #059669 100%)">
      <div className="flex items-end gap-4 flex-wrap mb-4">
        <PeriodeBar value={p} onChange={setP} />
        <Field label={tt("Classe")}><select value={classe} onChange={(e) => setClasse(e.target.value)} className={inputCls}><option value="">{tt("Toutes")}</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((c) => <option key={c} value={c}>{tt("Classe {{c}}", { c })}</option>)}</select></Field>
        <label className="flex items-center gap-2 text-sm text-ink-700 pb-2"><input type="checkbox" checked={masquer} onChange={(e) => setMasquer(e.target.checked)} />{" "}{tt("Masquer les soldes nuls")}</label>
      </div>
      <Async s={st}>{(b) => {
        const rows = b.lignes.filter((l) => (!classe || l.compte[0] === classe) && (!masquer || Math.abs(l.debit) + Math.abs(l.credit) > 0.004));
        const parClasse = Object.values(b.lignes.reduce((a: any, l) => { const k = l.compte[0]; a[k] = a[k] || { classe: `Cl. ${k}`, debit: 0, credit: 0 }; a[k].debit += l.debit; a[k].credit += l.credit; return a; }, {})) as any[];
        return (
          <>
            <div className="flex gap-2 mb-3 flex-wrap">
              <Tag tone={b.equilibre ? 'success' : 'danger'}>{b.equilibre ? tt("✓ Balance équilibrée") : tt("✗ Déséquilibre")}</Tag>
              <Tag tone="accent">{tt("Débit : {{fcfa}}", { fcfa: fcfa(b.total_debit) })}</Tag><Tag tone="accent">{tt("Crédit : {{fcfa}}", { fcfa: fcfa(b.total_credit) })}</Tag>
            </div>
            <div className="h-56 mb-4">
              <ResponsiveContainer width="100%" height="100%"><BarChart data={parClasse} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} /><XAxis dataKey="classe" tick={{ fontSize: 11 }} tickLine={false} />
                <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={50} /><RTooltip content={<MoneyTooltip />} />
                <Bar dataKey="debit" name="Débit" fill={C.blue} radius={[4, 4, 0, 0]} /><Bar dataKey="credit" name="Crédit" fill={C.accent} radius={[4, 4, 0, 0]} />
              </BarChart></ResponsiveContainer>
            </div>
            <DataTable cols={[
              { key: 'compte', label: tt("Compte"), mono: true }, { key: 'libelle', label: tt("Libellé") }, { key: 'debit', label: tt("Débit"), money: true }, { key: 'credit', label: tt("Crédit"), money: true },
              { key: 'solde_debiteur', label: tt("Solde D"), money: true }, { key: 'solde_crediteur', label: tt("Solde C"), money: true },
            ]} rows={rows} maxH="520px" footer={{ debit: fcfa(rows.reduce((s, r) => s + r.debit, 0)), credit: fcfa(rows.reduce((s, r) => s + r.credit, 0)),
              solde_debiteur: fcfa(rows.reduce((s, r) => s + r.solde_debiteur, 0)), solde_crediteur: fcfa(rows.reduce((s, r) => s + r.solde_crediteur, 0)) }} />
          </>
        );
      }}</Async>
    </Panel>
  );
}