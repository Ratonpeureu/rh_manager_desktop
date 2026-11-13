import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Plus, Trash2, FileText, Search, X, Save,
  Calendar, User, ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';

import {
  listElementsPaie,
  addElementPaie,
  deleteElementPaie,
} from '@/lib/api_routes/pai_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const TYPES_ELEMENT = [
  { v: 'avance',                 l: tt("Avance") },
  { v: 'acompte',                l: tt("Acompte") },
  { v: 'rappel',                 l: tt("Rappel") },
  { v: 'retenue_exceptionnelle', l: tt("Retenue exceptionnelle") },
  { v: 'autre',                  l: tt("Autre") },
];

function currentPeriode() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F';
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */

export default function PaieElementsPage() {
  const [loading, setLoading]   = useState(true);
  const [employes, setEmployes] = useState<any[]>([]);
  const [search, setSearch]     = useState('');
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null);
  const [periode, setPeriode]   = useState(currentPeriode());

  const [elements, setElements] = useState<any[]>([]);
  const [loadingEls, setLoadingEls] = useState(false);

  const [showAdd, setShowAdd]   = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const emps = await getEmployes(true);
        setEmployes(Array.isArray(emps) ? emps : []);
      } catch (e: any) {
        toast.error(e?.message ?? tt("Erreur de chargement"));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const fetchElements = useCallback(async () => {
    if (!selectedEmp || !periode) { setElements([]); return; }
    setLoadingEls(true);
    try {
      const els = await listElementsPaie(selectedEmp.id, periode);
      setElements(Array.isArray(els) ? els : []);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur"));
      setElements([]);
    } finally {
      setLoadingEls(false);
    }
  }, [selectedEmp, periode]);

  useEffect(() => { fetchElements(); }, [fetchElements]);

  const empFiltered = useMemo(() => {
    if (!search.trim()) return employes.slice(0, 50);
    const s = search.toLowerCase();
    return employes.filter((e: any) =>
      (e.nom || '').toLowerCase().includes(s) ||
      (e.prenom || '').toLowerCase().includes(s) ||
      (e.matricule || '').toLowerCase().includes(s)
    ).slice(0, 50);
  }, [employes, search]);

  const totals = useMemo(() => {
    let deductions = 0, additions = 0;
    elements.forEach((el: any) => {
      const m = Number(el.montant || 0);
      if (el.est_deduction) deductions += m;
      else additions += m;
    });
    return { deductions, additions, net: additions - deductions };
  }, [elements]);

  const handleDelete = async (el: any) => {
    if (!selectedEmp) return;
    if (!confirm(`Supprimer "${el.libelle || el.type_element}" ?`)) return;
    setDeleting(el.id);
    try {
      await deleteElementPaie(selectedEmp.id, periode, el.id);
      toast.success(tt("Élément supprimé"));
      await fetchElements();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur suppression"));
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <LoadingBlock label={tt("Chargement…")} />;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">

      <BackLink to="/app/paie" label={tt("Retour au module paie")} />

      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.45) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <FileText className="h-3 w-3 text-accent-600" />{tt("Paie · Éléments manuels")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Avances")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">{tt("& rappels")}</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Saisie ponctuelle d'avances, acomptes, rappels ou retenues exceptionnelles par employé et par période.")}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 animate-slide-up">

        {/* ═══════ SÉLECTION EMPLOYÉ ═══════ */}
        <div className="panel overflow-hidden h-fit lg:sticky lg:top-4">
          <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="label-micro mb-2">{tt("Choisir un employé")}</div>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tt("Nom, prénom, matricule…")}
                className="ps-9"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="p-3 max-h-[520px] overflow-y-auto space-y-1.5">
            {empFiltered.length === 0 ? (
              <div className="py-8 text-center text-sm text-ink-500">{tt("Aucun employé")}</div>
            ) : (
              empFiltered.map((e: any) => {
                const active = selectedEmp?.id === e.id;
                return (
                  <button
                    key={e.id}
                    onClick={() => setSelectedEmp(e)}
                    className="w-full text-start p-2.5 rounded-md border transition-all flex items-center gap-3"
                    style={{
                      borderColor: active ? '#F5C518' : '#D9D6C6',
                      background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                      boxShadow: active ? '0 4px 12px -2px rgba(245,197,24,0.35)' : undefined,
                    }}
                  >
                    <Avatar emp={e} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-ink-900">
                        {e.nom} {e.prenom}
                      </div>
                      <div className="font-mono text-[10px] text-ink-500">{e.matricule}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ═══════ CONTENU PRINCIPAL ═══════ */}
        <div className="space-y-4">

          {/* Barre période + actions */}
          <div className="panel p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <Field label={tt("Période")} className="w-[140px]">
              <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder={tt("AAAA-MM")} />
            </Field>
            {selectedEmp && (
              <div className="flex-1 min-w-0">
                <div className="label-micro">{tt("Employé sélectionné")}</div>
                <div className="font-display text-xl text-ink-900 leading-tight truncate">
                  {selectedEmp.nom} {selectedEmp.prenom}
                </div>
              </div>
            )}
            <Button
              onClick={() => setShowAdd(true)}
              disabled={!selectedEmp}
              className="btn-accent"
            >
              <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Ajouter un élément")}</Button>
          </div>

          {/* Sans employé */}
          {!selectedEmp ? (
            <div className="panel py-20 text-center">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                <User className="h-6 w-6 text-ink-400" />
              </div>
              <div className="text-sm text-ink-600 font-medium">{tt("Sélectionne un employé pour gérer ses éléments")}</div>
            </div>
          ) : (
            <>
              {/* Totaux */}
              <div className="grid grid-cols-3 gap-3">
                <Counter label={tt("Ajouts (rappels)")} value={formatFcfa(totals.additions)} tone="emerald" />
                <Counter label={tt("Retenues / avances")} value={formatFcfa(totals.deductions)} tone="rose" />
                <Counter label={tt("Solde net")}        value={formatFcfa(totals.net)}        tone={totals.net >= 0 ? 'ink' : 'amber'} />
              </div>

              {/* Liste éléments */}
              <div className="panel overflow-hidden">
                {loadingEls ? (
                  <div className="py-12 text-center">
                    <Spinner className="h-5 w-5 inline" />
                  </div>
                ) : elements.length === 0 ? (
                  <div className="py-16 text-center">
                    <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                      <FileText className="h-6 w-6 text-ink-400" />
                    </div>
                    <div className="text-sm text-ink-600 font-medium">{tt("Aucun élément pour cette période")}</div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-base">
                      <thead>
                        <tr>
                          <th>{tt("Type")}</th>
                          <th>{tt("Libellé")}</th>
                          <th>{tt("Montant")}</th>
                          <th>{tt("Nature")}</th>
                          <th>{tt("Créé le")}</th>
                          <th aria-label={tt("Actions")} />
                        </tr>
                      </thead>
                      <tbody>
                        {elements.map((el: any) => (
                          <tr key={el.id}>
                            <td><span className="tag">{TYPES_ELEMENT.find(t => t.v === el.type_element)?.l ?? el.type_element}</span></td>
                            <td className="font-medium">{el.libelle || '—'}</td>
                            <td className="num font-mono font-semibold">{formatFcfa(el.montant)}</td>
                            <td>
                              {el.est_deduction
                                ? <span className="tag-danger">{tt("Retenue")}</span>
                                : el.imposable
                                  ? <span className="tag-accent">{tt("Imposable")}</span>
                                  : <span className="tag-success">{tt("Exonéré")}</span>}
                            </td>
                            <td className="text-[12px] text-ink-500">
                              {el.created_at ? String(el.created_at).slice(0, 10) : '—'}
                            </td>
                            <td className="text-end">
                              <button
                                onClick={() => handleDelete(el)}
                                disabled={deleting === el.id}
                                className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-red-300 hover:bg-red-50 inline-flex items-center justify-center"
                              >
                                {deleting === el.id ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5 text-danger" />}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ═══════ MODAL AJOUT ═══════ */}
      {showAdd && selectedEmp && (
        <AddElementModal
          employe={selectedEmp}
          periode={periode}
          onClose={() => setShowAdd(false)}
          onSaved={async () => { setShowAdd(false); await fetchElements(); }}
        />
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MODAL AJOUT
   ════════════════════════════════════════════════════════════════════════ */
function AddElementModal({
  employe, periode, onClose, onSaved,
}: { employe: any; periode: string; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [data, setData] = useState<any>({
    type_element: 'avance',
    libelle: '',
    montant: '',
    imposable: false,
    est_deduction: true,
  });
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: any) => setData((d: any) => ({ ...d, [k]: v }));

  const handleSave = async () => {
    if (!data.libelle?.trim()) { toast.error(tt("Libellé obligatoire")); return; }
    if (!data.montant || Number(data.montant) <= 0) { toast.error(tt("Montant invalide")); return; }
    setBusy(true);
    try {
      await addElementPaie(employe.id, periode, {
        ...data,
        montant: Number(data.montant),
      });
      toast.success(tt("Élément ajouté"));
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur ajout"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg panel overflow-hidden animate-slide-up">
        <div className="px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}>
            <Plus className="h-5 w-5" strokeWidth={2.6} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">{employe.nom} {employe.prenom} · {periode}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("Nouvel élément manuel")}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <Field label={tt("Type *")}>
            <select value={data.type_element} onChange={(e) => set('type_element', e.target.value)} className="input-base">
              {TYPES_ELEMENT.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
            </select>
          </Field>
          <Field label={tt("Libellé *")}>
            <Input value={data.libelle} onChange={(e) => set('libelle', e.target.value)} placeholder={tt("Ex : Avance de janvier")} />
          </Field>
          <Field label={tt("Montant (FCFA) *")}>
            <Input type="number" value={data.montant} onChange={(e) => set('montant', e.target.value)} />
          </Field>

          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
            <input type="checkbox" checked={!!data.est_deduction} onChange={(e) => set('est_deduction', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div>
              <div className="text-sm font-semibold text-ink-900">{tt("Est une retenue (déduit du net)")}</div>
              <div className="text-[11px] text-ink-500">{tt("Coche pour avance, acompte, retenue. Décoche pour rappel à ajouter.")}</div>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
            <input type="checkbox" checked={!!data.imposable} onChange={(e) => set('imposable', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
            <div>
              <div className="text-sm font-semibold text-ink-900">{tt("Imposable")}</div>
              <div className="text-[11px] text-ink-500">{tt("Soumis aux cotisations")}</div>
            </div>
          </label>
        </div>

        <div className="px-6 py-4 border-t border-ink-200 flex justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}{tt("Ajouter")}</Button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PRIMITIVES
   ════════════════════════════════════════════════════════════════════════ */
function Avatar({ emp }: { emp: any }) {
  const initials = `${emp.nom?.[0] ?? ''}${emp.prenom?.[0] ?? ''}`.toUpperCase() || '?';
  const src = emp.avatar_url || (emp.photo_b64 ? `data:image/png;base64,${emp.photo_b64}` : undefined);
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-ink-100 font-mono text-sm font-bold text-ink-700 border border-ink-200 shadow-flat">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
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