import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Plus, Pencil, Trash2, Users2, X, Save, Search,
  UserPlus, UserMinus, Calendar, ChevronDown, Scale,
} from 'lucide-react';
import toast from 'react-hot-toast';

import {
  listRegimes,
  createRegime,
  updateRegime,
  deleteRegime,
  assignerRegimeEmploye,
  retirerRegimeEmploye,
  getRegimeEmploye,
  listReglesPaie,
} from '@/lib/api_routes/pai_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { tt } from '@/i18n/translate';

/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */

function emptyRegime() {
  return {
    code: '',
    libelle: '',
    description: '',
    actif: true,
    config_specifique: {},
  };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */

export default function PaieRegimesPage() {
  const [loading, setLoading]   = useState(true);
  const [regimes, setRegimes]   = useState<any[]>([]);
  const [regles, setRegles]     = useState<any[]>([]);
  const [employes, setEmployes] = useState<any[]>([]);

  const [editing, setEditing]   = useState<any | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Assignations employés
  const [empSearch, setEmpSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null);
  const [empRegime, setEmpRegime] = useState<any | null>(null);
  const [assignBusy, setAssignBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [rgs, rs, emps] = await Promise.all([
        listRegimes(false),
        listReglesPaie(false),
        getEmployes(true),
      ]);
      setRegimes(Array.isArray(rgs) ? rgs : []);
      setRegles(Array.isArray(rs) ? rs : []);
      setEmployes(Array.isArray(emps) ? emps : []);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  /* ── Charger régime de l'employé sélectionné ── */
  useEffect(() => {
    if (!selectedEmp) { setEmpRegime(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const res = await getRegimeEmploye(selectedEmp.id);
        if (!cancelled) setEmpRegime(res?.regime_actif ?? null);
      } catch {
        if (!cancelled) setEmpRegime(null);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedEmp]);

  /* ── Stats ── */
  const stats = useMemo(() => {
    const reglesByRegime = new Map<string, number>();
    regles.forEach((r: any) => {
      if (r.regime_id) reglesByRegime.set(r.regime_id, (reglesByRegime.get(r.regime_id) ?? 0) + 1);
    });
    return {
      total: regimes.length,
      actifs: regimes.filter(r => r.actif).length,
      reglesAffectees: regles.filter((r: any) => r.regime_id).length,
      reglesByRegime,
    };
  }, [regimes, regles]);

  /* ── Actions régime ── */
  const handleDelete = async (r: any) => {
    if (!confirm(`Supprimer le régime "${r.libelle || r.code}" ?`)) return;
    setDeleting(r.id);
    try {
      await deleteRegime(r.id);
      toast.success(tt("Régime supprimé"));
      await refresh();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur suppression"));
    } finally {
      setDeleting(null);
    }
  };

  /* ── Assignations employés ── */
  const empFiltered = useMemo(() => {
    if (!empSearch.trim()) return employes.slice(0, 30);
    const s = empSearch.toLowerCase();
    return employes.filter((e: any) =>
      (e.nom || '').toLowerCase().includes(s) ||
      (e.prenom || '').toLowerCase().includes(s) ||
      (e.matricule || '').toLowerCase().includes(s)
    ).slice(0, 30);
  }, [employes, empSearch]);

  const handleAssign = async (regimeId: string) => {
    if (!selectedEmp) return;
    setAssignBusy(true);
    try {
      await assignerRegimeEmploye(selectedEmp.id, regimeId, today(), null);
      toast.success(tt("Régime assigné"));
      // refresh régime employé
      const res = await getRegimeEmploye(selectedEmp.id);
      setEmpRegime(res?.regime_actif ?? null);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur assignation"));
    } finally {
      setAssignBusy(false);
    }
  };

  const handleUnassign = async () => {
    if (!selectedEmp) return;
    if (!confirm(tt("Retirer le régime de {{nom}} {{prenom}} ?", { nom: selectedEmp.nom, prenom: selectedEmp.prenom }))) return;
    setAssignBusy(true);
    try {
      await retirerRegimeEmploye(selectedEmp.id);
      toast.success(tt("Régime retiré"));
      setEmpRegime(null);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur retrait"));
    } finally {
      setAssignBusy(false);
    }
  };

  if (loading) return <LoadingBlock label={tt("Chargement des régimes…")} />;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">

      {/* ═══════ BACK ═══════ */}
      <Link
        to="/app/paie"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900 group"
      >
        <span className="h-8 w-8 rounded-md bg-white border border-ink-200 shadow-flat flex items-center justify-center transition-all group-hover:border-ink-300 group-hover:-translate-x-0.5">
          <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
        </span>{tt("Retour au module paie")}</Link>

      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
          }}
        />
        <div
          className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.55) 0%, transparent 70%)' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <Users2 className="h-3 w-3 text-accent-600" />{tt("Paie · Groupes de règles")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Régimes de")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">paiement</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Un régime regroupe plusieurs règles. Chaque employé peut être rattaché à un régime spécifique.")}</p>
          </div>

          <Button onClick={() => setEditing(emptyRegime())} className="btn-accent">
            <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Nouveau régime")}</Button>
        </div>
      </header>

      {/* ═══════ STATS ═══════ */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Counter label={tt("Régimes")}          value={stats.total}            tone="ink" />
        <Counter label={tt("Actifs")}           value={stats.actifs}           tone="emerald" />
        <Counter label={tt("Règles affectées")} value={stats.reglesAffectees}  tone="amber" />
        <Counter label={tt("Employés")}         value={employes.length}         tone="rose" />
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          1. LISTE DES RÉGIMES
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="animate-slide-up">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
            style={{ background: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)' }}
          >
            1
          </div>
          <div>
            <div className="label-micro">{tt("Étape 1")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("Catalogue des régimes")}</div>
          </div>
        </div>

        {regimes.length === 0 ? (
          <div className="panel py-16 text-center">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
              <Users2 className="h-6 w-6 text-ink-400" />
            </div>
            <div className="text-sm text-ink-600 font-medium">{tt("Aucun régime pour l'instant")}</div>
            <Button onClick={() => setEditing(emptyRegime())} className="btn-accent mt-4">
              <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Créer le premier régime")}</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
            {regimes.map((r) => (
              <RegimeCard
                key={r.id}
                regime={r}
                reglesCount={stats.reglesByRegime.get(r.id) ?? 0}
                onEdit={() => setEditing({ ...r })}
                onDelete={() => handleDelete(r)}
                deleting={deleting === r.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          2. ASSIGNATIONS EMPLOYÉS
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="animate-slide-up">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise"
            style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}
          >
            2
          </div>
          <div>
            <div className="label-micro">{tt("Étape 2")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("Assigner un régime à un employé")}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* ── Sélection employé ── */}
          <div className="panel overflow-hidden">
            <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
              <div className="label-micro mb-2">{tt("a. Choisir un employé")}</div>
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <Input
                  value={empSearch}
                  onChange={(e) => setEmpSearch(e.target.value)}
                  placeholder={tt("Nom, prénom, matricule…")}
                  className="ps-9 h-11"
                />
                {empSearch && (
                  <button
                    onClick={() => setEmpSearch('')}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 max-h-[420px] overflow-y-auto space-y-1.5">
              {empFiltered.length === 0 ? (
                <div className="py-10 text-center text-sm text-ink-500">{tt("Aucun employé")}</div>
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
                        <div className="text-[11px] text-ink-500 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono font-semibold bg-ink-100 px-1.5 py-0.5 rounded">
                            {e.matricule}
                          </span>
                          {e.poste && <span className="truncate">{e.poste}</span>}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* ── Régime actif + actions ── */}
          <div className="panel overflow-hidden">
            <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
              <div className="label-micro">{tt("b. Régime actuel & assignation")}</div>
            </div>

            {!selectedEmp ? (
              <div className="py-16 text-center px-6">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                  <UserPlus className="h-6 w-6 text-ink-400" />
                </div>
                <div className="text-sm text-ink-600 font-medium">{tt("Sélectionne un employé pour voir et modifier son régime")}</div>
              </div>
            ) : (
              <div className="p-5 space-y-5">
                {/* Bandeau employé */}
                <div className="flex items-center gap-3 p-3 rounded-lg bg-ink-50 border border-ink-200">
                  <Avatar emp={selectedEmp} big />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xl font-bold text-ink-900 truncate">
                      {selectedEmp.nom} {selectedEmp.prenom}
                    </div>
                    <div className="text-[12px] text-ink-600 flex items-center gap-2 mt-0.5">
                      <span className="font-mono font-semibold bg-white px-1.5 py-0.5 rounded border border-ink-200 shadow-flat">
                        {selectedEmp.matricule}
                      </span>
                      {selectedEmp.poste && <span>{selectedEmp.poste}</span>}
                    </div>
                  </div>
                </div>

                {/* Régime actuel */}
                <div>
                  <div className="label-micro mb-2">{tt("Régime actif")}</div>
                  {empRegime ? (
                    <div
                      className="relative panel overflow-hidden p-4"
                      style={{
                        background: 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)',
                        borderColor: '#F5C518',
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] font-bold text-accent-700">{empRegime.code}</div>
                          <div className="font-display text-lg font-bold text-ink-900">{empRegime.libelle}</div>
                          {empRegime.description && (
                            <div className="text-[12px] text-ink-600 mt-1">{empRegime.description}</div>
                          )}
                          <div className="flex items-center gap-2 mt-2 text-[11px] text-ink-600">
                            {empRegime.date_debut && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />{tt("Depuis {{date_debut}}", { date_debut: empRegime.date_debut })}</span>
                            )}
                            {empRegime.date_fin && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />{tt("Jusqu'au {{date_fin}}", { date_fin: empRegime.date_fin })}</span>
                            )}
                          </div>
                        </div>
                        <Button
                          onClick={handleUnassign}
                          disabled={assignBusy}
                          className="btn-danger"
                        >
                          {assignBusy ? <Spinner className="h-4 w-4" /> : <UserMinus className="h-4 w-4" strokeWidth={2.6} />}{tt("Retirer")}</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-4 text-sm text-ink-500 text-center">{tt("Aucun régime spécifique — régime par défaut appliqué")}</div>
                  )}
                </div>

                {/* Assigner un nouveau régime */}
                <div>
                  <div className="label-micro mb-2">{tt("Assigner / remplacer")}</div>
                  {regimes.length === 0 ? (
                    <div className="text-sm text-ink-500">{tt("Crée d'abord un régime ci-dessus.")}</div>
                  ) : (
                    <div className="space-y-2">
                      {regimes.filter(r => r.actif).map((r) => {
                        const isCurrent = empRegime?.id === r.id;
                        return (
                          <button
                            key={r.id}
                            onClick={() => !isCurrent && handleAssign(r.id)}
                            disabled={assignBusy || isCurrent}
                            className="w-full flex items-center gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-accent-400 hover:bg-accent-50/40 transition-all text-start disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <div
                              className="h-9 w-9 rounded-md flex items-center justify-center shrink-0 shadow-flat"
                              style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
                            >
                              <Users2 className="h-4 w-4 text-ink-900" strokeWidth={2.6} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-mono text-[11px] font-bold text-ink-500">{r.code}</div>
                              <div className="text-sm font-semibold text-ink-900 truncate">{r.libelle}</div>
                            </div>
                            {isCurrent ? (
                              <span className="tag-accent">{tt("Actuel")}</span>
                            ) : (
                              <UserPlus className="h-4 w-4 text-ink-500" strokeWidth={2.4} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════ MODAL CREATE / EDIT ═══════ */}
      {editing && (
        <RegimeEditor
          initial={editing}
          regles={regles}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await refresh(); }}
        />
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   REGIME CARD
   ════════════════════════════════════════════════════════════════════════ */
function RegimeCard({
  regime, reglesCount, onEdit, onDelete, deleting,
}: {
  regime: any;
  reglesCount: number;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  return (
    <div
      className="relative panel panel-hover overflow-hidden p-5"
      style={{ opacity: regime.actif ? 1 : 0.6 }}
    >
      <div className="flex items-start gap-3">
        <div
          className="h-12 w-12 rounded-xl flex items-center justify-center shadow-raise shrink-0"
          style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
        >
          <Users2 className="h-6 w-6 text-ink-900" strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] font-bold text-ink-500 tracking-wider">{regime.code}</div>
          <div className="font-display text-xl font-bold text-ink-900 leading-tight">{regime.libelle}</div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onEdit}
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 hover:bg-ink-50 transition-all inline-flex items-center justify-center"
            title={tt("Modifier")}
          >
            <Pencil className="h-3.5 w-3.5 text-ink-700" />
          </button>
          <button
            onClick={onDelete}
            disabled={deleting}
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-red-300 hover:bg-red-50 transition-all inline-flex items-center justify-center"
            title={tt("Supprimer")}
          >
            {deleting ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5 text-danger" />}
          </button>
        </div>
      </div>

      {regime.description && (
        <p className="mt-3 text-[12px] text-ink-600 leading-relaxed">{regime.description}</p>
      )}

      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <span className="tag">
          <Scale className="h-3 w-3" />{tt("{{count}} règle(s)", { count: reglesCount })}</span>
        {regime.actif
          ? <span className="tag-success">{tt("Actif")}</span>
          : <span className="tag">{tt("Désactivé")}</span>}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   AVATAR
   ════════════════════════════════════════════════════════════════════════ */
function Avatar({ emp, big = false }: { emp: any; big?: boolean }) {
  const initials = `${emp.nom?.[0] ?? ''}${emp.prenom?.[0] ?? ''}`.toUpperCase() || '?';
  const src = emp.avatar_url || (emp.photo_b64 ? `data:image/png;base64,${emp.photo_b64}` : undefined);
  const size = big ? 'h-14 w-14 text-xl' : 'h-10 w-10 text-sm';
  return (
    <div
      className={`relative flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-md bg-ink-100 font-mono font-bold text-ink-700 border border-ink-200 shadow-flat`}
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   COUNTER (réutilisable)
   ════════════════════════════════════════════════════════════════════════ */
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

/* ════════════════════════════════════════════════════════════════════════
   ÉDITEUR DE RÉGIME (modal)
   ════════════════════════════════════════════════════════════════════════ */

function RegimeEditor({
  initial, regles, onClose, onSaved,
}: {
  initial: any;
  regles: any[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const [r, setR] = useState<any>(initial);
  const [saving, setSaving] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const isEdit = Boolean(r.id);

  const configJson = useMemo(() => {
    try { return JSON.stringify(r.config_specifique ?? {}, null, 2); }
    catch { return '{}'; }
  }, [r.config_specifique]);
  const [configText, setConfigText] = useState(configJson);

  const set = (k: string, v: any) => setR((cur: any) => ({ ...cur, [k]: v }));

  // Règles associées à ce régime (en édition seulement)
  const reglesDuRegime = useMemo(() => {
    if (!r.id) return [];
    return regles.filter((rg: any) => rg.regime_id === r.id);
  }, [r.id, regles]);

  const handleSave = async () => {
    if (!r.code?.trim()) { toast.error(tt("Code obligatoire")); return; }
    if (!r.libelle?.trim()) { toast.error(tt("Libellé obligatoire")); return; }

    let cfg = r.config_specifique ?? {};
    if (showConfig) {
      try { cfg = configText.trim() ? JSON.parse(configText) : {}; }
      catch { toast.error(tt("JSON de configuration invalide")); return; }
    }

    const payload = { ...r, config_specifique: cfg };

    setSaving(true);
    try {
      if (isEdit) {
        await updateRegime(r.id, payload);
        toast.success(tt("Régime mis à jour"));
      } else {
        await createRegime(payload);
        toast.success(tt("Régime créé"));
      }
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur sauvegarde"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl panel overflow-hidden animate-slide-up">
        {/* En-tête modal */}
        <div className="relative px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shadow-raise"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
          >
            <Users2 className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro">{isEdit ? tt("Modification") : tt("Création")}</div>
            <div className="font-display text-2xl text-ink-900 leading-tight">
              {isEdit ? (r.libelle || r.code) : tt("Nouveau régime")}
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Corps */}
        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={tt("Code *")}>
              <Input
                value={r.code ?? ''}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                placeholder={tt("REGIME_CADRE_SUP")}
                disabled={isEdit}
              />
            </Field>
            <Field label={tt("Libellé *")}>
              <Input
                value={r.libelle ?? ''}
                onChange={(e) => set('libelle', e.target.value)}
                placeholder={tt("Régime Cadre Supérieur")}
              />
            </Field>
          </div>

          <Field label={tt("Description")}>
            <Input
              value={r.description ?? ''}
              onChange={(e) => set('description', e.target.value)}
              placeholder={tt("Transport + compétence senior + résultat")}
            />
          </Field>

          {/* Toggle actif */}
          <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat hover:border-ink-300 transition-all cursor-pointer">
            <input
              type="checkbox"
              checked={!!r.actif}
              onChange={(e) => set('actif', e.target.checked)}
              className="mt-1 h-4 w-4 accent-accent-500"
            />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink-900">{tt("Régime actif")}</div>
              <div className="text-[11px] text-ink-500 mt-0.5">{tt("Décocher pour désactiver sans supprimer")}</div>
            </div>
          </label>

          {/* Règles rattachées (info, lecture seule) */}
          {isEdit && (
            <div>
              <div className="label-micro mb-2">{tt("Règles rattachées")}</div>
              {reglesDuRegime.length === 0 ? (
                <div className="rounded-md border border-dashed border-ink-300 bg-ink-50/40 p-3 text-[12px] text-ink-500 text-center">{tt("Aucune règle ne référence ce régime pour l'instant. Va dans")}{" "}<strong>{tt("Règles")}</strong>{" "}{tt("pour rattacher une règle à ce régime.")}</div>
              ) : (
                <ul className="space-y-1.5">
                  {reglesDuRegime.map((rg: any) => (
                    <li
                      key={rg.id}
                      className="flex items-center gap-2 p-2 rounded-md border border-ink-200 bg-white shadow-flat"
                    >
                      <Scale className="h-3.5 w-3.5 text-ink-500 shrink-0" />
                      <span className="font-mono text-[11px] font-bold text-ink-500">{rg.code}</span>
                      <span className="text-sm text-ink-900 font-medium truncate">{rg.libelle}</span>
                      {!rg.actif && <span className="tag ms-auto">{tt("Désactivée")}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Config spécifique JSON */}
          <div>
            <button
              type="button"
              onClick={() => setShowConfig(s => !s)}
              className="w-full flex items-center gap-2 text-start p-3 rounded-md border border-ink-200 bg-white hover:bg-ink-50 shadow-flat transition-all"
            >
              <span className="label-micro">{tt("Configuration spécifique (JSON, optionnel)")}</span>
              <ChevronDown
                className={`h-4 w-4 ms-auto text-ink-500 transition-transform ${showConfig ? 'rotate-180' : ''}`}
              />
            </button>
            {showConfig && (
              <textarea
                value={configText}
                onChange={(e) => setConfigText(e.target.value)}
                className="input-base font-mono text-xs min-h-[140px] py-2 mt-3"
                spellCheck={false}
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent flex items-center justify-end gap-2">
          <Button onClick={onClose} className="btn-ghost">{tt("Annuler")}</Button>
          <Button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}
            {isEdit ? tt("Enregistrer") : tt("Créer le régime")}
          </Button>
        </div>
      </div>
    </div>
  );
}