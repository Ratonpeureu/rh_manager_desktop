import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Receipt, Search, Calculator, Users,
  X, Play, ChevronDown, Filter, CheckSquare, Square,
  Download, Mail, FileArchive, AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createPortal } from 'react-dom';
import {
  listBulletins,
  calculerBulletin,
  batchCalculerBulletins,
  downloadBulletinsZip,
  getBulletinsRejetes,
  envoyerBulletins,
} from '@/lib/api_routes/pai_api';
import {
  triggerBlobDownload,
} from '@/lib/api'
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { motion, AnimatePresence } from 'framer-motion'
import PaieBulletinDetailPage from './PaieBulletinDetailPage'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */
function currentPeriode() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F';
}

type Vue = 'tous' | 'rejetes';

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */
export default function PaieBulletinsPage() {
  const navigate = useNavigate();

  const [loading, setLoading]     = useState(true);
  const [bulletins, setBulletins] = useState<any[]>([]);
  const [rejetes, setRejetes]     = useState<any[]>([]);
  const [employes, setEmployes]   = useState<any[]>([]);

  const [periode, setPeriode]     = useState(currentPeriode());
  const [empFilter, setEmpFilter] = useState<string>('');
  const [statutFilter, setStatutFilter] = useState<string>('');
  const [search, setSearch]       = useState('');
  const [vue, setVue]             = useState<Vue>('tous');

  const [showCalc, setShowCalc]   = useState(false);
  const [showBatch, setShowBatch] = useState(false);
  const [showSend, setShowSend]   = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [openId, setOpenId] = useState<string | null>(null)


  const refresh = useCallback(async () => {
    try {
      const [bls, rej, emps] = await Promise.all([
        listBulletins({ periode, employe_id: empFilter || undefined, statut: statutFilter || undefined }),
        getBulletinsRejetes(periode || undefined, empFilter || undefined).catch(() => null),
        getEmployes(true),
      ]);
      setBulletins(Array.isArray(bls) ? bls : []);
      setRejetes(Array.isArray(rej?.bulletins) ? rej!.bulletins : []);
      setEmployes(Array.isArray(emps) ? emps : []);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"));
    } finally {
      setLoading(false);
    }
  }, [periode, empFilter, statutFilter]);

  useEffect(() => { refresh(); }, [refresh]);

  const empById = useMemo(() => {
    const m = new Map<string, any>();
    employes.forEach((e: any) => m.set(String(e.id), e));
    return m;
  }, [employes]);

  const baseList = vue === 'rejetes' ? rejetes : bulletins;

  const filtered = useMemo(() => {
    if (!search.trim()) return baseList;
    const s = search.toLowerCase();
    return baseList.filter((b: any) => {
      const e = empById.get(String(b.employe_id));
      const name = `${e?.nom ?? ''} ${e?.prenom ?? ''} ${e?.matricule ?? ''} ${b.employe_id}`.toLowerCase();
      return name.includes(s);
    });
  }, [baseList, search, empById]);

  const stats = useMemo(() => ({
    total: bulletins.length,
    brouillons: bulletins.filter((b: any) => b.statut === 'brouillon').length,
    valides_rh: bulletins.filter((b: any) => (b.statut || '').includes('valide_rh')).length,
    payes: bulletins.filter((b: any) => (b.statut || '').includes('paye') || (b.statut || '').includes('payé')).length,
    rejetes: rejetes.length,
  }), [bulletins, rejetes]);

  const handleDownloadZip = async () => {
    if (!periode.trim()) { toast.error(tt("Période obligatoire")); return; }
    setBusyAction('zip');
    try {
      const { blob, filename } = await downloadBulletinsZip(periode, {
        statut: statutFilter || undefined,
        employeIds: empFilter ? [empFilter] : undefined,
      });
      triggerBlobDownload(blob, filename);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur téléchargement ZIP"));
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) return <LoadingBlock label={tt("Chargement des bulletins…")} />;

  return (
    <div className="w-full overflow-x-hidden">
      <motion.div
        animate={{ marginRight: openId ? 'min(42rem, 100vw)' : '0rem' }}
        transition={{ type: 'tween', duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
        className="relative space-y-6 pb-16 animate-fade-in"
      >

      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.45) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <Receipt className="h-3 w-3 text-accent-600" />{tt("Paie · Bulletins de salaire")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Bulletins")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">{tt("de paie")}</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Calcul individuel, calcul en masse, suivi du workflow, envoi et archive ZIP.")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setShowCalc(true)} className="btn-outline">
              <Calculator className="h-4 w-4" strokeWidth={2.6} />{tt("Calculer 1 bulletin")}</Button>
            <Button onClick={() => setShowBatch(true)} className="btn-accent">
              <Users className="h-4 w-4" strokeWidth={2.6} />{tt("Calcul en masse")}</Button>
            <Button onClick={handleDownloadZip} disabled={busyAction === 'zip'} className="btn-outline">
              {busyAction === 'zip' ? <Spinner className="h-4 w-4" /> : <FileArchive className="h-4 w-4" strokeWidth={2.6} />}{tt("ZIP de la période")}</Button>
            <Button onClick={() => setShowSend(true)} className="btn-outline">
              <Mail className="h-4 w-4" strokeWidth={2.6} />{tt("Envoyer aux employés")}</Button>
          </div>
        </div>
      </header>

      {/* ═══════ STATS ═══════ */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Counter label={tt("Période")}      value={stats.total}       tone="ink" />
        <Counter label={tt("Brouillons")}   value={stats.brouillons}  tone="amber" />
        <Counter label={tt("Validés RH")}   value={stats.valides_rh}  tone="emerald" />
        <Counter label={tt("Payés")}        value={stats.payes}       tone="rose" />
        <Counter label={tt("Rejetés")}      value={stats.rejetes}     tone="rose" />
      </section>

      {/* ═══════ VUES ═══════ */}
      <div className="flex items-center gap-1">
        <VueButton active={vue === 'tous'} onClick={() => setVue('tous')} label={tt("Tous les bulletins")} count={bulletins.length} />
        <VueButton active={vue === 'rejetes'} onClick={() => setVue('rejetes')} label={tt("Rejetés")} count={rejetes.length} danger />
      </div>

      {/* ═══════ FILTRES ═══════ */}
      <section className="panel p-4 flex flex-wrap gap-3 items-end animate-slide-up">
        <Field label={tt("Période")} className="w-[140px]">
          <Input
            type="month"
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
          />
        </Field>
        <Field label={tt("Employé")} className="flex-1 min-w-[200px]">
          <select value={empFilter} onChange={(e) => setEmpFilter(e.target.value)} className="input-base">
            <option value="">{tt("Tous")}</option>
            {employes.map((e: any) => (
              <option key={e.id} value={e.id}>{e.nom} {e.prenom} · {e.matricule}</option>
            ))}
          </select>
        </Field>
        {vue === 'tous' && (
          <Field label={tt("Statut")} className="w-[180px]">
            <Input value={statutFilter} onChange={(e) => setStatutFilter(e.target.value)} placeholder={tt("brouillon, valide_rh…")} />
          </Field>
        )}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tt("Recherche nom / matricule…")} className="ps-9" />
          {search && (
            <button onClick={() => setSearch('')} className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* ═══════ TABLE BULLETINS ═══════ */}
      <section className="panel overflow-hidden animate-slide-up">
        {filtered.length === 0 ? (
          <div className="py-20 text-center">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
              {vue === 'rejetes'
                ? <AlertTriangle className="h-6 w-6 text-ink-400" />
                : <Receipt className="h-6 w-6 text-ink-400" />}
            </div>
            <div className="text-sm text-ink-600 font-medium">
              {vue === 'rejetes' ? tt("Aucun bulletin rejeté pour ces critères") : tt("Aucun bulletin pour ces critères")}
            </div>
            {vue === 'tous' && (
              <Button onClick={() => setShowBatch(true)} className="btn-accent mt-4">
                <Users className="h-4 w-4" strokeWidth={2.6} />{tt("Calculer la période")}</Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>{tt("Employé")}</th>
                  <th>{tt("Période")}</th>
                  <th>{tt("Jours")}</th>
                  <th>{tt("Brut")}</th>
                  <th>{tt("Cotis. sal.")}</th>
                  <th>{tt("Net à payer")}</th>
                  {vue === 'rejetes' ? <th>{tt("Motif du rejet")}</th> : <th>{tt("Statut")}</th>}
                  <th aria-label={tt("Actions")} />
                </tr>
              </thead>
              <tbody>
                {filtered.map((b: any) => {
                  const e = empById.get(String(b.employe_id));
                  return (
                    <tr key={b.id} className="cursor-pointer" onClick={() => setOpenId(String(b.id))}>

                      <td>
                        <div className="font-semibold text-ink-900">{e ? `${e.nom} ${e.prenom}` : (b.employe_nom ?? b.employe_id)}</div>
                        {e?.matricule && <div className="font-mono text-[11px] text-ink-500">{e.matricule}</div>}
                      </td>
                      <td className="num">{b.periode}</td>
                      <td className="num">
                        {b.jours_travailles ?? '—'} <span className="text-ink-400">/ {b.jours_ouvres_theoriques ?? '—'}</span>
                      </td>
                      <td className="num font-mono">{formatFcfa(b.salaire_brut)}</td>
                      <td className="num font-mono text-ink-600">{formatFcfa(b.total_cotis_sal)}</td>
                      <td className="num font-mono font-bold text-ink-900">{formatFcfa(b.net_a_payer)}</td>
                      {vue === 'rejetes'
                        ? <td className="text-[12px] text-danger italic max-w-[280px] truncate">{b.commentaire_rejet || '—'}</td>
                        : <td><StatutTag statut={b.statut} /></td>}
                      <td className="text-end">
                        <ArrowRight className="inline h-4 w-4 text-ink-400" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ═══════ MODALS ═══════ */}
      {showCalc && (
        <CalcOneModal
          employes={employes}
          defaultPeriode={periode}
          onClose={() => setShowCalc(false)}
          onDone={async () => { setShowCalc(false); await refresh(); }}
        />
      )}
      {showBatch && (
        <BatchModal
          employes={employes}
          defaultPeriode={periode}
          onClose={() => setShowBatch(false)}
          onDone={async () => { setShowBatch(false); await refresh(); }}
        />
      )}
      {showSend && (
        <SendBulletinsModal
          employes={employes}
          defaultPeriode={periode}
          defaultStatut={statutFilter}
          onClose={() => setShowSend(false)}
          onDone={async () => { setShowSend(false); await refresh(); }}
        />
      )}
      </motion.div>

      {/* ═══════ DRAWER DÉTAIL BULLETIN ═══════ */}
      <AnimatePresence>
        {openId && (
          <motion.aside
            key="bulletin-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            className="fixed top-0 end-0 z-[100] h-full w-full max-w-2xl bg-ink-50 shadow-raise border-s border-ink-200 flex flex-col"
            role="dialog"
            aria-modal="false"
            aria-label={tt("Détail du bulletin")}
          >
            <div className="flex items-center gap-3 bg-ink-50/95 backdrop-blur border-b border-ink-200 px-5 py-4 shrink-0">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-900 text-accent-400 shrink-0">
                <Receipt className="h-5 w-5" />
              </span>
              <h2 className="flex-1 font-display text-xl text-ink-900 leading-tight">{tt("Détail du bulletin")}</h2>
              <button
                onClick={() => setOpenId(null)}
                aria-label={tt("Fermer")}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <PaieBulletinDetailPage id={openId} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   CALCUL 1 BULLETIN
   ════════════════════════════════════════════════════════════════════════ */
function CalcOneModal({
  employes, defaultPeriode, onClose, onDone,
}: {
  employes: any[];
  defaultPeriode: string;
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const [empId, setEmpId]     = useState('');
  const [periode, setPeriode] = useState(defaultPeriode);
  const [contexte, setContexte] = useState({
    kpi_atteint: false,
    score_evaluation: '',
    sanction_ce_mois: false,
    absences_injustifiees: 0,
    demission_en_cours: false,
    en_periode_essai: false,
  });
  const [busy, setBusy] = useState(false);
  const [showCtx, setShowCtx] = useState(false);

  const handleCalc = async () => {
    if (!empId) { toast.error(tt("Choisis un employé")); return; }
    if (!periode.trim()) { toast.error(tt("Période obligatoire")); return; }
    setBusy(true);
    try {
      const ctx: any = { ...contexte };
      if (ctx.score_evaluation === '') delete ctx.score_evaluation;
      else ctx.score_evaluation = Number(ctx.score_evaluation);
      await calculerBulletin(empId, periode, ctx);
      toast.success(tt("Bulletin calculé"));
      await onDone();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur calcul"));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <ModalShell title={tt("Calculer un bulletin")} subtitle={tt("Pour un employé donné")} iconBg="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)" onClose={onClose}>
      <div className="space-y-4">
        <Field label={tt("Employé *")}>
          <select value={empId} onChange={(e) => setEmpId(e.target.value)} className="input-base">
            <option value="">{tt("— Choisir un employé —")}</option>
            {employes.map((e: any) => (
              <option key={e.id} value={e.id}>{e.nom} {e.prenom} · {e.matricule}</option>
            ))}
          </select>
        </Field>
        <Field label={tt("Période *")}>
          <Input
            type="month"
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
          />
        </Field>

        <button type="button" onClick={() => setShowCtx(s => !s)} className="w-full flex items-center gap-2 p-3 rounded-md border border-ink-200 bg-white hover:bg-ink-50 shadow-flat transition-all">
          <Filter className="h-3.5 w-3.5 text-accent-600" />
          <span className="label-micro">{tt("Contexte du mois (optionnel)")}</span>
          <ChevronDown className={`h-4 w-4 ms-auto text-ink-500 transition-transform ${showCtx ? 'rotate-180' : ''}`} />
        </button>

        {showCtx && (
          <div className="space-y-3 p-4 rounded-md bg-ink-50/40 border border-ink-200">
            <CheckRow label={tt("KPI atteint ce mois")}           checked={contexte.kpi_atteint}        onChange={(v) => setContexte(c => ({ ...c, kpi_atteint: v }))} />
            <CheckRow label={tt("Sanction disciplinaire ce mois")} checked={contexte.sanction_ce_mois}   onChange={(v) => setContexte(c => ({ ...c, sanction_ce_mois: v }))} />
            <CheckRow label={tt("Démission en cours")}             checked={contexte.demission_en_cours} onChange={(v) => setContexte(c => ({ ...c, demission_en_cours: v }))} />
            <CheckRow label={tt("En période d'essai")}             checked={contexte.en_periode_essai}   onChange={(v) => setContexte(c => ({ ...c, en_periode_essai: v }))} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={tt("Score évaluation (sur 5)")}>
                <Input type="number" step="0.1" value={contexte.score_evaluation} onChange={(e) => setContexte(c => ({ ...c, score_evaluation: e.target.value }))} />
              </Field>
              <Field label={tt("Absences injustifiées (jours)")}>
                <Input type="number" value={contexte.absences_injustifiees} onChange={(e) => setContexte(c => ({ ...c, absences_injustifiees: Number(e.target.value) }))} />
              </Field>
            </div>
          </div>
        )}
      </div>

      <ModalFooter
        onCancel={onClose}
        onConfirm={handleCalc}
        confirmLabel="Calculer"
        confirmIcon={<Calculator className="h-4 w-4" strokeWidth={2.6} />}
        busy={busy}
      />
    </ModalShell>,
    document.body
  );
}

/* ════════════════════════════════════════════════════════════════════════
   CALCUL EN MASSE
   ════════════════════════════════════════════════════════════════════════ */
function BatchModal({
  employes, defaultPeriode, onClose, onDone,
}: {
  employes: any[];
  defaultPeriode: string;
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const [periode, setPeriode] = useState(defaultPeriode);
  const [allEmployees, setAllEmployees] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const handleBatch = async () => {
    if (!periode.trim()) { toast.error(tt("Période obligatoire")); return; }
    if (!allEmployees && selected.size === 0) { toast.error(tt("Sélectionne au moins un employé")); return; }
    setBusy(true);
    try {
      const ids = allEmployees ? null : Array.from(selected);
      const res: any = await batchCalculerBulletins(periode, ids, null);
      const count = res?.bulletins_generes ?? res?.count ?? res?.length ?? '?';
      toast.success(tt("Calcul en masse lancé · {{v_count}} bulletins", { v_count: count }));
      await onDone();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur batch"));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <ModalShell title={tt("Calcul en masse")} subtitle={tt("Tous les employés actifs ou sélection")} iconBg="linear-gradient(135deg, #F5C518 0%, #B88800 100%)" onClose={onClose}>
      <div className="space-y-4">
        <Field label={tt("Période *")}>
          <Input
            type="month"
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
          />
        </Field>

        <div className="space-y-2">
          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all cursor-pointer">
            <input type="radio" checked={allEmployees} onChange={() => setAllEmployees(true)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div>
              <div className="text-sm font-semibold text-ink-900">{tt("Tous les employés actifs")}</div>
              <div className="text-[11px] text-ink-500 mt-0.5">{tt("{{length}} employé(s) seront traités", { length: employes.length })}</div>
            </div>
          </label>
          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all cursor-pointer">
            <input type="radio" checked={!allEmployees} onChange={() => setAllEmployees(false)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div>
              <div className="text-sm font-semibold text-ink-900">{tt("Sélection manuelle")}</div>
              <div className="text-[11px] text-ink-500 mt-0.5">{tt("{{size}} sélectionné(s)", { size: selected.size })}</div>
            </div>
          </label>
        </div>

        {!allEmployees && (
          <div className="max-h-[280px] overflow-y-auto rounded-md border border-ink-200 bg-white p-2 space-y-1">
            {employes.map((e: any) => {
              const checked = selected.has(String(e.id));
              return (
                <button key={e.id} type="button" onClick={() => toggle(String(e.id))}
                  className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-ink-50 transition-all text-start">
                  {checked
                    ? <CheckSquare className="h-4 w-4 text-accent-600" strokeWidth={2.6} />
                    : <Square className="h-4 w-4 text-ink-400" strokeWidth={2.2} />}
                  <span className="text-sm font-semibold text-ink-900">{e.nom} {e.prenom}</span>
                  <span className="font-mono text-[11px] text-ink-500 ms-auto">{e.matricule}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ModalFooter
        onCancel={onClose}
        onConfirm={handleBatch}
        confirmLabel={`Lancer · ${allEmployees ? employes.length : selected.size} bulletin(s)`}
        confirmIcon={<Play className="h-4 w-4" strokeWidth={2.6} />}
        busy={busy}
      />
    </ModalShell>,
    document.body
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ENVOI DES BULLETINS AUX EMPLOYÉS (envoyerBulletins)
   ════════════════════════════════════════════════════════════════════════ */
function SendBulletinsModal({
  employes, defaultPeriode, defaultStatut, onClose, onDone,
}: {
  employes: any[];
  defaultPeriode: string;
  defaultStatut: string;
  onClose: () => void;
  onDone: () => void | Promise<void>;
}) {
  const [periode, setPeriode] = useState(defaultPeriode);
  const [statut, setStatut]   = useState(defaultStatut || 'valide_rh');
  const [messageRh, setMessageRh] = useState('');
  const [tous, setTous] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const handleSend = async () => {
    if (!periode.trim()) { toast.error(tt("Période obligatoire")); return; }
    if (!tous && selected.size === 0) { toast.error(tt("Sélectionne au moins un employé")); return; }
    setBusy(true);
    try {
      const res = await envoyerBulletins({
        periode,
        statut: statut || undefined,
        tous: tous || undefined,
        employe_ids: tous ? undefined : Array.from(selected),
        message_rh: messageRh.trim() || undefined,
      });
      toast.success(`Bulletins envoyés · ${res?.envoyes ?? 0}/${res?.total ?? 0}`);
      await onDone();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur envoi"));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <ModalShell title={tt("Envoyer les bulletins")} subtitle={tt("À l'employé propriétaire de chaque bulletin")} iconBg="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)" onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={tt("Période *")}>
            <Input
              type="month"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
            />
          </Field>
          <Field label={tt("Statut ciblé")}>
            <select value={statut} onChange={(e) => setStatut(e.target.value)} className="input-base">
              <option value="valide_rh">{tt("Validés RH")}</option>
              <option value="valide_compta">{tt("Validés Compta")}</option>
              <option value="paye">{tt("Payés")}</option>
              <option value="brouillon">{tt("Brouillons")}</option>
            </select>
          </Field>
        </div>

        <Field label={tt("Message RH (optionnel)")}>
          <textarea value={messageRh} onChange={(e) => setMessageRh(e.target.value)}
            className="input-base min-h-[80px] py-2" placeholder={tt("Note jointe à l'envoi des bulletins…")} />
        </Field>

        <div className="space-y-2">
          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all cursor-pointer">
            <input type="radio" checked={tous} onChange={() => setTous(true)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div>
              <div className="text-sm font-semibold text-ink-900">{tt("Tous les bulletins du statut")}</div>
              <div className="text-[11px] text-ink-500 mt-0.5">{tt("Pour la période et le statut sélectionnés")}</div>
            </div>
          </label>
          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all cursor-pointer">
            <input type="radio" checked={!tous} onChange={() => setTous(false)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div>
              <div className="text-sm font-semibold text-ink-900">{tt("Sélection d'employés")}</div>
              <div className="text-[11px] text-ink-500 mt-0.5">{tt("{{size}} sélectionné(s)", { size: selected.size })}</div>
            </div>
          </label>
        </div>

        {!tous && (
          <div className="max-h-[240px] overflow-y-auto rounded-md border border-ink-200 bg-white p-2 space-y-1">
            {employes.map((e: any) => {
              const checked = selected.has(String(e.id));
              return (
                <button key={e.id} type="button" onClick={() => toggle(String(e.id))}
                  className="w-full flex items-center gap-2 p-2 rounded-md hover:bg-ink-50 transition-all text-start">
                  {checked
                    ? <CheckSquare className="h-4 w-4 text-accent-600" strokeWidth={2.6} />
                    : <Square className="h-4 w-4 text-ink-400" strokeWidth={2.2} />}
                  <span className="text-sm font-semibold text-ink-900">{e.nom} {e.prenom}</span>
                  <span className="font-mono text-[11px] text-ink-500 ms-auto">{e.matricule}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ModalFooter
        onCancel={onClose}
        onConfirm={handleSend}
        confirmLabel="Envoyer"
        confirmIcon={<Mail className="h-4 w-4" strokeWidth={2.6} />}
        busy={busy}
      />
    </ModalShell>,
    document.body
  );
}

/* ════════════════════════════════════════════════════════════════════════
   UTILS MODAL (partagé)
   ════════════════════════════════════════════════════════════════════════ */
function ModalShell({
  title, subtitle, iconBg, onClose, children,
}: { title: string; subtitle: string; iconBg: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl panel overflow-hidden animate-slide-up">
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: iconBg }}>
            <Calculator className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">{subtitle}</div>
            <div className="font-display text-2xl text-ink-900 leading-tight">{title}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5 max-h-[70vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

function ModalFooter({
  onCancel, onConfirm, confirmLabel, confirmIcon, busy,
}: { onCancel: () => void; onConfirm: () => void; confirmLabel: string; confirmIcon: any; busy: boolean }) {
  return (
    <div className="mt-6 pt-4 border-t border-ink-200 flex justify-end gap-2">
      <Button onClick={onCancel} className="btn-ghost">{tt("Annuler")}</Button>
      <Button onClick={onConfirm} disabled={busy} className="btn-primary">
        {busy ? <Spinner className="h-4 w-4" /> : confirmIcon}
        {confirmLabel}
      </Button>
    </div>
  );
}

function CheckRow({
  label, checked, onChange,
}: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-accent-500" />
      <span className="text-sm font-semibold text-ink-800">{label}</span>
    </label>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   SHARED
   ════════════════════════════════════════════════════════════════════════ */
function VueButton({ active, onClick, label, count, danger = false }: { active: boolean; onClick: () => void; label: string; count: number; danger?: boolean }) {
  return (
    <button onClick={onClick}
      className="inline-flex items-center gap-2 px-4 h-10 rounded-md text-sm font-semibold transition-all border"
      style={{
        background: active ? (danger ? 'linear-gradient(180deg, #FEF2F2 0%, #FEE2E2 100%)' : 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)') : '#FFFFFF',
        borderColor: active ? (danger ? '#FCA5A5' : '#F5C518') : '#E5E2D2',
        color: active ? (danger ? '#991B1B' : '#0F0E0A') : '#494638',
      }}>
      {label}
      <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md font-mono text-[10px] font-bold"
        style={{ background: active ? (danger ? '#FCA5A5' : '#F5C518') : '#F5F2E5', color: active ? '#0F0E0A' : '#6E6A5A' }}>{count}</span>
    </button>
  );
}

function StatutTag({ statut }: { statut: string }) {
  const lower = (statut || '').toLowerCase();
  let cls = 'tag';
  if (lower.includes('paye') || lower.includes('payé') || lower.includes('valide_compta')) cls = 'tag-success';
  else if (lower.includes('rejet') || lower.includes('annul')) cls = 'tag-danger';
  else if (lower.includes('valide') || lower.includes('attente')) cls = 'tag-accent';
  return <span className={cls}>{statut || '—'}</span>;
}

function Counter({
  label, value, tone,
}: { label: string; value: number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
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
      <div className="font-mono text-2xl font-bold tabular-nums" style={{ color: tones.text }}>{value}</div>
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