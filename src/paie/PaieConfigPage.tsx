import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Save, SlidersHorizontal, Percent, Calculator,
  Clock, Plus, Trash2,
  PiggyBank, RefreshCw, TrendingUp, Wallet,
  Receipt, Building2, Calendar,
  FileText, Search, X, User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getConfigPaie, updateConfigPaie, setRegimeDefaut, listRegimes,
  getMasseSalariale,
  listElementsPaie, addElementPaie, deleteElementPaie,
} from '@/lib/api_routes/pai_api';
import { getEmployes } from '@/lib/api_routes/emp_api'
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { createPortal } from 'react-dom'
import ModelesBulletinSection from './ModelesBulletinSection'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
/* ════════════════════════════════════════════════════════════════════════
   HELPERS PARTAGÉS
   ════════════════════════════════════════════════════════════════════════ */

function currentPeriode() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat(appLocale()).format(Math.round(Number(n))) + ' F';
}

function formatNum(n: any) {
  if (n === null || n === undefined) return '—';
  return new Intl.NumberFormat(appLocale()).format(Number(n));
}

const TYPES_ELEMENT = [
  { v: 'avance', l: tt("Avance") },
  { v: 'acompte', l: tt("Acompte") },
  { v: 'rappel', l: tt("Rappel") },
  { v: 'retenue_exceptionnelle', l: tt("Retenue exceptionnelle") },
  { v: 'autre', l: tt("Autre") },
];

/* ════════════════════════════════════════════════════════════════════════
   PAGE PRINCIPALE — 3 onglets
   ════════════════════════════════════════════════════════════════════════ */

type Tab = 'config' | 'masse' | 'elements' | 'modeles';
export default function PaiePage() {
  const [tab, setTab] = useState<Tab>('config');

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">

      {/* ═══════ TABS ═══════ */}
      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn active={tab === 'config'} onClick={() => setTab('config')} icon={SlidersHorizontal} label={tt("Configuration")} />
        <TabBtn active={tab === 'masse'} onClick={() => setTab('masse')} icon={PiggyBank} label={tt("Masse salariale")} />
        <TabBtn active={tab === 'elements'} onClick={() => setTab('elements')} icon={FileText} label={tt("Éléments manuels")} />
        <TabBtn active={tab === 'modeles'} onClick={() => setTab('modeles')} icon={Receipt} label={tt("Modèles de bulletin")} />
      </div>

      {tab === 'config' && <ConfigSection />}
      {tab === 'masse' && <MasseSection />}
      {tab === 'elements' && <ElementsSection />}
      {tab === 'modeles' && <ModelesBulletinSection />}
    </div>
  );
}

function TabBtn({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 h-11 rounded-md text-sm font-semibold transition-all"
      style={{
        background: active ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)' : 'transparent',
        border: active ? '1px solid #F5C518' : '1px solid transparent',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   1) CONFIGURATION PAIE
   ════════════════════════════════════════════════════════════════════════ */

// Clés déjà rendues par une UI dédiée + clés méta non éditables.
// Tout champ du backend HORS de cette liste apparaît dans le bloc "Autres paramètres".
const CONFIG_KNOWN_KEYS = [
  'id', 'regime_defaut_id', 'template_bulletin_id', 'updated_at', 'created_at', 'entreprise_id',
  'taux_ipres_a_sal', 'taux_ipres_a_pat', 'plafond_ipres_a',
  'taux_ipres_b_sal', 'taux_ipres_b_pat', 'plafond_ipres_b',
  'taux_css_sal', 'taux_css_pat', 'plafond_css', 'taux_css_at_pat',
  'bareme_trimf', 'bareme_ir',
  'heures_normales_semaine', 'majoration_hs_25', 'majoration_hs_50',
];

// Libellé lisible pour une clé brute (ex: "mode_calcul_paie" → "Mode calcul paie")
function prettyKeyLabel(k: string) {
  return k
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function ConfigSection() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingRegime, setSavingRegime] = useState(false);
  const [cfg, setCfg] = useState<any>(null);
  const [regimes, setRegimes] = useState<any[]>([]);
  const [regimeDefaut, setRegimeDefautLocal] = useState<string>('');

  const refresh = useCallback(async () => {
    try {
      const [c, rgs] = await Promise.all([
        getConfigPaie(),
        listRegimes(false),
      ]);
      setCfg(c ?? {});
      setRegimes(Array.isArray(rgs) ? rgs : []);
      setRegimeDefautLocal(c?.regime_defaut_id ?? '');
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const set = (k: string, v: any) => setCfg((c: any) => ({ ...c, [k]: v }));
  const setNum = (k: string, v: string) => set(k, v === '' ? null : Number(v));

  const handleSave = async () => {
    if (!cfg) return;
    setSaving(true);
    try {
      const { id, regime_defaut_id, updated_at, ...payload } = cfg;
      await updateConfigPaie(payload);
      toast.success(tt("Configuration enregistrée"));
      await refresh();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur sauvegarde"));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRegimeDefaut = async () => {
    if (!regimeDefaut) { toast.error(tt("Choisis un régime")); return; }
    setSavingRegime(true);
    try {
      await setRegimeDefaut(regimeDefaut);
      toast.success(tt("Régime par défaut enregistré"));
      await refresh();
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur sauvegarde"));
    } finally {
      setSavingRegime(false);
    }
  };

  // Tous les autres champs configurables réellement renvoyés .
  const extraKeys = useMemo(
    () => Object.keys(cfg || {}).filter((k) => !CONFIG_KNOWN_KEYS.includes(k)),
    [cfg],
  );

  if (loading || !cfg) return <LoadingBlock label={tt("Chargement de la configuration…")} />;

  return (
    <div className="space-y-6">
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.45) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <SlidersHorizontal className="h-3 w-3 text-accent-600" />{tt("Paie · Paramètres légaux")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Configuration")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">paie</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Taux IPRES, CSS, barèmes TRIMF & IR, heures normales et majorations. Modifiable à tout moment.")}</p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}{tt("Enregistrer la configuration")}</Button>
        </div>
      </header>

      <SectionNum number="A" title={tt("Régime de paiement par défaut")} tone="ink">
        <div className="panel p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <Field label={tt("Régime appliqué quand l'employé n'a pas de régime spécifique")} className="flex-1">
            <select value={regimeDefaut} onChange={(e) => setRegimeDefautLocal(e.target.value)} className="input-base">
              <option value="">{tt("— Aucun régime par défaut —")}</option>
              {regimes.filter(r => r.actif).map((r: any) => (
                <option key={r.id} value={r.id}>{r.libelle || r.code}</option>
              ))}
            </select>
          </Field>
          <Button onClick={handleSaveRegimeDefaut} disabled={savingRegime} className="btn-accent">
            {savingRegime ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}{tt("Définir")}</Button>
        </div>
      </SectionNum>

      <SectionNum number="B" title={tt("IPRES — Cotisations retraite")} tone="emerald" icon={Percent}>
        <div className="panel p-5 grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
          <div>
            <div className="label-micro mb-3">{tt("Tranche A (jusqu'à plafond A)")}</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={tt("Salarié %")}><Input type="number" step="0.01" value={cfg.taux_ipres_a_sal ?? ''} onChange={(e) => setNum('taux_ipres_a_sal', e.target.value)} /></Field>
              <Field label={tt("Patronal %")}><Input type="number" step="0.01" value={cfg.taux_ipres_a_pat ?? ''} onChange={(e) => setNum('taux_ipres_a_pat', e.target.value)} /></Field>
            </div>
            <Field label={tt("Plafond A (FCFA)")} className="mt-3"><Input type="number" value={cfg.plafond_ipres_a ?? ''} onChange={(e) => setNum('plafond_ipres_a', e.target.value)} /></Field>
          </div>
          <div>
            <div className="label-micro mb-3">{tt("Tranche B (cadres, jusqu'à plafond B)")}</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={tt("Salarié %")}><Input type="number" step="0.01" value={cfg.taux_ipres_b_sal ?? ''} onChange={(e) => setNum('taux_ipres_b_sal', e.target.value)} /></Field>
              <Field label={tt("Patronal %")}><Input type="number" step="0.01" value={cfg.taux_ipres_b_pat ?? ''} onChange={(e) => setNum('taux_ipres_b_pat', e.target.value)} /></Field>
            </div>
            <Field label={tt("Plafond B (FCFA)")} className="mt-3"><Input type="number" value={cfg.plafond_ipres_b ?? ''} onChange={(e) => setNum('plafond_ipres_b', e.target.value)} /></Field>
          </div>
        </div>
      </SectionNum>

      <SectionNum number="C" title={tt("CSS — Caisse de Sécurité Sociale")} tone="amber" icon={Percent}>
        <div className="panel p-5 grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-5">
          <div>
            <div className="label-micro mb-3">{tt("Maladie")}</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={tt("Salarié %")}><Input type="number" step="0.01" value={cfg.taux_css_sal ?? ''} onChange={(e) => setNum('taux_css_sal', e.target.value)} /></Field>
              <Field label={tt("Patronal %")}><Input type="number" step="0.01" value={cfg.taux_css_pat ?? ''} onChange={(e) => setNum('taux_css_pat', e.target.value)} /></Field>
            </div>
            <Field label={tt("Plafond CSS (FCFA)")} className="mt-3"><Input type="number" value={cfg.plafond_css ?? ''} onChange={(e) => setNum('plafond_css', e.target.value)} /></Field>
          </div>
          <div>
            <div className="label-micro mb-3">{tt("Accidents du travail / Prestations familiales")}</div>
            <Field label={tt("Patronal AT/PF %")}><Input type="number" step="0.01" value={cfg.taux_css_at_pat ?? ''} onChange={(e) => setNum('taux_css_at_pat', e.target.value)} /></Field>
          </div>
        </div>
      </SectionNum>

      <SectionNum number="D" title={tt("TRIMF — Barème mensuel")} tone="rose" icon={Calculator}>
        <BaremeEditor rows={cfg.bareme_trimf ?? []} onChange={(rows) => set('bareme_trimf', rows)} />
      </SectionNum>

      <SectionNum number="E" title={tt("IR — Impôt sur le revenu mensuel")} tone="indigo" icon={Calculator}>
        <BaremeEditor rows={cfg.bareme_ir ?? []} onChange={(rows) => set('bareme_ir', rows)} />
      </SectionNum>

      <SectionNum number="F" title={tt("Heures normales & majorations")} tone="cyan" icon={Clock}>
        <div className="panel p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label={tt("Heures normales / semaine")}><Input type="number" value={cfg.heures_normales_semaine ?? ''} onChange={(e) => setNum('heures_normales_semaine', e.target.value)} /></Field>
          <Field label={tt("Majoration HS niveau 1 (%)")}><Input type="number" step="0.01" value={cfg.majoration_hs_25 ?? ''} onChange={(e) => setNum('majoration_hs_25', e.target.value)} /></Field>
          <Field label={tt("Majoration HS niveau 2 (%)")}><Input type="number" step="0.01" value={cfg.majoration_hs_50 ?? ''} onChange={(e) => setNum('majoration_hs_50', e.target.value)} /></Field>
        </div>
      </SectionNum>

      {/* G — TOUS les autres paramètres configurables exposés 
            (mode de calcul de paie, options, etc.). Rendus selon leur type. */}
      {extraKeys.length > 0 && (
        <SectionNum number="G" title={tt("Autres paramètres configurables")} tone="ink" icon={SlidersHorizontal}>
          <ConfigExtrasEditor cfg={cfg} keys={extraKeys} onChange={set} />
        </SectionNum>
      )}

      <div className="sticky bottom-4 z-10 flex justify-end animate-slide-up">
        <Button onClick={handleSave} disabled={saving} className="btn-primary shadow-raise-lg">
          {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />}{tt("Enregistrer la configuration")}</Button>
      </div>
    </div>
  );
}

/* Éditeur générique : rend chaque champ supplémentaire selon son type réel.
   - booléen   → case à cocher
   - nombre    → input number
   - chaîne    → input texte
   - objet/tab → textarea JSON (édition brute, renvoyée telle quelle)
   Aucune clé inventée : on n'affiche que ce que le backend a renvoyé. */
function ConfigExtrasEditor({
  cfg, keys, onChange,
}: { cfg: any; keys: string[]; onChange: (k: string, v: any) => void }) {
  return (
    <div className="panel p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
      {keys.map((k) => {
        const v = cfg[k];
        const label = prettyKeyLabel(k);

        if (typeof v === 'boolean') {
          return (
            <Field key={k} label={label}>
              <label className="flex items-center gap-2 h-10 px-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer hover:border-ink-300">
                <input
                  type="checkbox"
                  checked={!!v}
                  onChange={(e) => onChange(k, e.target.checked)}
                  className="h-4 w-4 accent-accent-500"
                />
                <span className="text-sm text-ink-800">{v ? tt("Activé") : tt("Désactivé")}</span>
              </label>
            </Field>
          );
        }

        if (typeof v === 'number') {
          return (
            <Field key={k} label={label}>
              <Input
                type="number"
                step="0.01"
                value={v ?? ''}
                onChange={(e) => onChange(k, e.target.value === '' ? null : Number(e.target.value))}
              />
            </Field>
          );
        }

        if (v !== null && typeof v === 'object') {
          // Objets / tableaux → édition JSON brute, renvoyée intacte au backend.
          return (
            <div key={k} className="sm:col-span-2 lg:col-span-3">
              <ConfigJsonField label={label} value={v} onChange={(parsed) => onChange(k, parsed)} />
            </div>
          );
        }

        // string, null, undefined → champ texte
        return (
          <Field key={k} label={label}>
            <Input
              value={v ?? ''}
              onChange={(e) => onChange(k, e.target.value)}
            />
          </Field>
        );
      })}
    </div>
  );
}

function ConfigJsonField({
  label, value, onChange,
}: { label: string; value: any; onChange: (parsed: any) => void }) {
  const [text, setText] = useState<string>(() => JSON.stringify(value, null, 2));
  const [error, setError] = useState<string | null>(null);

  const handleChange = (t: string) => {
    setText(t);
    try {
      const parsed = JSON.parse(t);
      setError(null);
      onChange(parsed);
    } catch {
      setError(tt("JSON invalide — non enregistré tant qu’il est incorrect"));
    }
  };

  return (
    <Field label={tt("{{label}} (JSON)", { label })}>
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        rows={6}
        className="input-base font-mono text-[12px] leading-relaxed w-full"
        spellCheck={false}
      />
      {error && <div className="mt-1 text-[11px] text-danger">{error}</div>}
    </Field>
  );
}

function BaremeEditor({ rows, onChange }: { rows: any[]; onChange: (rows: any[]) => void }) {
  const update = (i: number, k: string, v: string) => {
    const next = [...rows];
    next[i] = { ...next[i], [k]: v === '' ? null : Number(v) };
    onChange(next);
  };
  const remove = (i: number) => { const next = [...rows]; next.splice(i, 1); onChange(next); };
  const add = () => onChange([...rows, { de: 0, a: null, taux: 0 }]);

  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>{tt("De (FCFA)")}</th>
              <th>{tt("À (FCFA)")}{" "}<span className="font-normal text-ink-400">{tt("— vide = illimité")}</span></th>
              <th>{tt("Taux %")}</th>
              <th aria-label={tt("Actions")} />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="text-center text-sm text-ink-500 py-6">{tt("Barème vide")}</td></tr>
            ) : rows.map((row, i) => (
              <tr key={i}>
                <td><Input type="number" value={row.de ?? ''} onChange={(e) => update(i, 'de', e.target.value)} /></td>
                <td><Input type="number" value={row.a ?? ''} onChange={(e) => update(i, 'a', e.target.value)} placeholder="∞" /></td>
                <td><Input type="number" step="0.01" value={row.taux ?? ''} onChange={(e) => update(i, 'taux', e.target.value)} /></td>
                <td className="text-end">
                  <button onClick={() => remove(i)} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:border-red-300 hover:bg-red-50 inline-flex items-center justify-center">
                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-3 border-t border-ink-200 bg-gradient-to-t from-ink-50/40 to-transparent">
        <Button onClick={add} className="btn-outline">
          <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Ajouter une tranche")}</Button>
      </div>
    </div>
  );
}

function SectionNum({
  number, title, tone, icon: Icon, children,
}: {
  number: string; title: string;
  tone: 'ink' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'cyan';
  icon?: any; children: React.ReactNode;
}) {
  const grad = {
    ink: 'linear-gradient(135deg, #494638 0%, #2F2D24 100%)',
    emerald: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    amber: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    rose: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
    indigo: 'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
    cyan: 'linear-gradient(135deg, #60A5FA 0%, #0891B2 100%)',
  }[tone];

  return (
    <section className="animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-md flex items-center justify-center text-white font-display text-lg font-bold shadow-raise" style={{ background: grad }}>
          {Icon ? <Icon className="h-4 w-4" strokeWidth={2.6} /> : number}
        </div>
        <div>
          <div className="label-micro">{tt("Bloc {{number}}", { number })}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{title}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   2) MASSE SALARIALE
   ════════════════════════════════════════════════════════════════════════ */

   function MasseSection() {
  const [periode, setPeriode] = useState(currentPeriode());
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const refresh = useCallback(async () => {
    if (!periode.trim()) return;
    setLoading(true);
    try {
      const r = await getMasseSalariale(periode);
      setData(r);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur de chargement"));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [periode]);

  useEffect(() => { refresh(); }, [refresh]);

  // ── Clés EXACTES renvoyées par masse_salariale() (paie_service.py) ──
  const totalBrut    = data?.total_brut;
  const totalNet     = data?.total_net_a_payer;
  const totalCotisSal = data?.total_cotis_sal;
  const totalCotisPat = data?.total_cotis_pat;
  const totalCoutEmp = data?.cout_total_entreprise;
  const totalAvances = data?.total_avances;
  const nbBulletins  = data?.nb_bulletins;
  const parStatut: Record<string, number> = data?.par_statut ?? {};
  const statutEntries = Object.entries(parStatut);

  const STATUT_LABEL: Record<string, string> = {
    brouillon: 'Brouillon',
    valide_rh: 'Validé RH',
    valide_compta: 'Validé compta',
    paye: 'Payé',
  };

  return (
    <div className="space-y-6">
      <header className="relative panel overflow-hidden animate-slide-up" style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}>
        <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
        <div className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.4) 0%, transparent 70%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <PiggyBank className="h-3 w-3 text-accent-600" />{tt("Paie · Vue comptable")}</div>
            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Masse")}{" "}<em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">salariale</span>
                <span className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
              </em>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Vue agrégée des bulletins de la période sélectionnée. Lecture seule.")}</p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={tt("Période")} className="w-[140px]">
              <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder={tt("AAAA-MM")} />
            </Field>
            <Button onClick={refresh} disabled={loading} className="btn-outline">
              {loading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" strokeWidth={2.6} />}{tt("Actualiser")}</Button>
          </div>
        </div>
      </header>

      {loading ? (
        <LoadingBlock label={tt("Calcul de la masse salariale…")} />
      ) : !data ? (
        <div className="panel py-20 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
            <PiggyBank className="h-6 w-6 text-ink-400" />
          </div>
          <div className="text-sm text-ink-600 font-medium">{tt("Aucune donnée pour {{periode}}", { periode })}</div>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <BigKpi label={tt("Brut total")} value={formatFcfa(totalBrut)} tone="ink" icon={Wallet} />
            <BigKpi label={tt("Net total versé")} value={formatFcfa(totalNet)} tone="emerald" icon={Wallet} />
            <BigKpi label={tt("Cotis. patronales")} value={formatFcfa(totalCotisPat)} tone="amber" icon={Building2} />
            <BigKpi label={tt("Coût total entreprise")} value={formatFcfa(totalCoutEmp)} tone="rose" icon={TrendingUp} highlight />
          </section>

          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Counter label={tt("Bulletins de la période")} value={formatNum(nbBulletins)} tone="ink" />
            <Counter label={tt("Total cotisations sal.")} value={formatFcfa(totalCotisSal)} tone="amber" />
            <Counter label={tt("Total avances déduites")} value={formatFcfa(totalAvances)} tone="rose" />
            <Counter label={tt("Coût total entreprise")} value={formatFcfa(totalCoutEmp)} tone="emerald" />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3 animate-slide-up">
            <div className="panel p-5">
              <div className="label-micro mb-3">{tt("Synthèse")}</div>
              <div className="space-y-2">
                <KVRow label={tt("Salaire brut total")} value={formatFcfa(totalBrut)} />
                <KVRow label={tt("Total cotisations salariales")} value={formatFcfa(totalCotisSal)} />
                <KVRow label={tt("Total avances déduites")} value={formatFcfa(totalAvances)} />
                <div className="rule-y my-2" />
                <KVRow label={tt("Net total versé")} value={formatFcfa(totalNet)} bold />
              </div>
            </div>
            <div className="panel p-5">
              <div className="label-micro mb-3">{tt("Charge employeur")}</div>
              <div className="space-y-2">
                <KVRow label={tt("Salaire brut total")} value={formatFcfa(totalBrut)} />
                <KVRow label={tt("Cotisations patronales")} value={formatFcfa(totalCotisPat)} />
                <div className="rule-y my-2" />
                <KVRow label={tt("Coût total entreprise")} value={formatFcfa(totalCoutEmp)} bold />
              </div>
            </div>
          </section>

          {statutEntries.length > 0 && (
            <SectionPlain title={tt("Statuts du workflow")} icon={Calendar}>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {statutEntries.map(([statut, count]) => (
                  <Counter
                    key={statut}
                    label={STATUT_LABEL[statut] ?? statut}
                    value={formatNum(count)}
                    tone={
                      statut.includes('paye') ? 'emerald' :
                        statut.includes('rejet') ? 'rose' :
                          statut.includes('valide') ? 'amber' : 'ink'
                    }
                  />
                ))}
              </div>
            </SectionPlain>
          )}

          <RawExtras data={data} known={[
            'periode', 'nb_bulletins',
            'total_brut', 'total_cotis_sal', 'total_cotis_pat',
            'total_net_a_payer', 'total_avances', 'cout_total_entreprise',
            'par_statut',
          ]} />
        </>
      )}
    </div>
  );
}

function RawExtras({ data, known }: { data: any; known: string[] }) {
  const extras = Object.entries(data || {}).filter(([k]) => !known.includes(k));
  if (extras.length === 0) return null;

  return (
    <SectionPlain title={tt("Autres données")} icon={TrendingUp}>
      <div className="panel p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {extras.map(([k, v]) => (
            <div key={k}>
              <div className="label-micro">{k}</div>
              <div className="font-mono text-sm font-semibold text-ink-900 break-all">
                {typeof v === 'object' ? JSON.stringify(v) : String(v)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SectionPlain>
  );
}

function BigKpi({ label, value, tone, icon: Icon, highlight = false }: { label: string; value: string; tone: 'ink' | 'emerald' | 'amber' | 'rose'; icon: any; highlight?: boolean }) {
  const tones = {
    ink: { border: '#D9D6C6', grad: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', text: '#2F2D24' },
    emerald: { border: '#A7F3D0', grad: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', text: '#065F46' },
    amber: { border: '#FDE68A', grad: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', text: '#92400E' },
    rose: { border: '#FECACA', grad: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', text: '#991B1B' },
  }[tone];

  return (
    <div className="relative panel panel-hover overflow-hidden p-5" style={{ borderColor: highlight ? '#F5C518' : tones.border, background: highlight ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF' }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</div>
        <div className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise shrink-0" style={{ background: tones.grad }}>
          <Icon className="h-4 w-4" strokeWidth={2.6} />
        </div>
      </div>
      <div className="kpi-value text-[32px] md:text-[40px]" style={{ color: tones.text }}>{value}</div>
    </div>
  );
}

function KVRow({ label, value, bold = false }: { label: string; value: any; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${bold ? 'font-bold text-ink-900' : 'text-ink-600'}`}>{label}</span>
      <span className={`font-mono tabular-nums ${bold ? 'text-base font-bold text-ink-900' : 'text-sm font-semibold text-ink-800'}`}>{value}</span>
    </div>
  );
}

function SectionPlain({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <section className="animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: 'linear-gradient(135deg, #F5C518 0%, #B88800 100%)' }}>
          <Icon className="h-4 w-4 text-ink-900" strokeWidth={2.6} />
        </div>
        <div>
          <div className="label-micro">{tt("Détail")}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{title}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   3) ÉLÉMENTS MANUELS
   ════════════════════════════════════════════════════════════════════════ */

function ElementsSection() {
  const [loading, setLoading] = useState(true);
  const [employes, setEmployes] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedEmp, setSelectedEmp] = useState<any | null>(null);
  const [periode, setPeriode] = useState(currentPeriode());
  const [elements, setElements] = useState<any[]>([]);
  const [loadingEls, setLoadingEls] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  // ── Rappel des derniers éléments ajoutés (sourcé backend, mémoire de session) ──
  const [rappels, setRappels] = useState<Array<{
    element: any;          // élément renvoyé 
    empNom: string;        // employé concerné
    empMatricule: string;
    periode: string;
    at: number;            // horodatage de l'action côté UI
  }>>([]);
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
  const handleElementAdded = useCallback((created: any) => {
    if (!selectedEmp) return;
    setRappels((prev) => [
      {
        element: created,
        empNom: `${selectedEmp.nom ?? ''} ${selectedEmp.prenom ?? ''}`.trim(),
        empMatricule: selectedEmp.matricule ?? '',
        periode,
        at: Date.now(),
      },
      ...prev,
    ].slice(0, 8)); // on garde les 8 derniers
  }, [selectedEmp, periode]);

  if (loading) return <LoadingBlock label={tt("Chargement…")} />;

  return (
    <div className="space-y-6">
      <header className="relative panel overflow-hidden animate-slide-up" style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}>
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
      {rappels.length > 0 && (
          <section className="animate-slide-up">
            <div className="panel overflow-hidden">
              <div className="px-5 py-3 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-md flex items-center justify-center text-white shadow-raise shrink-0" style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}>
                    <Clock className="h-3.5 w-3.5" strokeWidth={2.6} />
                  </span>
                  <div>
                    <div className="label-micro">{tt("Rappel")}</div>
                    <div className="font-display text-base text-ink-900 leading-tight">{tt("Derniers éléments ajoutés")}</div>
                  </div>
                </div>
                <button
                  onClick={() => setRappels([])}
                  className="text-[11px] font-semibold text-ink-500 hover:text-ink-800 inline-flex items-center gap-1"
                >
                  <X className="h-3.5 w-3.5" />{" "}{tt("Effacer")}</button>
              </div>
              <ul className="divide-y divide-ink-100">
                {rappels.map((r, i) => {
                  const el = r.element || {};
                  const typeLabel = TYPES_ELEMENT.find(t => t.v === el.type_element)?.l ?? el.type_element ?? '—';
                  return (
                    <li key={`${el.id ?? i}-${r.at}`} className="flex items-center gap-3 px-5 py-3">
                      <span className="h-9 w-9 rounded-md bg-ink-50 border border-ink-200 shadow-flat flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-ink-500" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-ink-900 truncate">{r.empNom || '—'}</span>
                          {r.empMatricule && <span className="font-mono text-[10px] text-ink-500">{r.empMatricule}</span>}
                          <span className="tag">{typeLabel}</span>
                          {el.est_deduction
                            ? <span className="tag-danger">{tt("Retenue")}</span>
                            : el.imposable
                              ? <span className="tag-accent">{tt("Imposable")}</span>
                              : <span className="tag-success">{tt("Exonéré")}</span>}
                        </div>
                        <div className="text-[12px] text-ink-500 truncate">
                          {el.libelle || '—'}{" "}{tt("· Période {{periode}}", { periode: r.periode })}</div>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="font-mono text-sm font-bold text-ink-900">{formatFcfa(el.montant)}</div>
                        <div className="text-[10px] text-ink-400">
                          {new Date(r.at).toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 animate-slide-up">
        <div className="panel overflow-hidden h-fit lg:sticky lg:top-4">
          <div className="p-4 border-b-2 border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
            <div className="label-micro mb-2">{tt("Choisir un employé")}</div>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tt("Nom, prénom, matricule…")} className="ps-9" />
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
                      <div className="truncate text-sm font-semibold text-ink-900">{e.nom} {e.prenom}</div>
                      <div className="font-mono text-[10px] text-ink-500">{e.matricule}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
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
            <Button onClick={() => setShowAdd(true)} disabled={!selectedEmp} className="btn-accent">
              <Plus className="h-4 w-4" strokeWidth={2.6} />{tt("Ajouter un élément")}</Button>
          </div>

          {!selectedEmp ? (
            <div className="panel py-20 text-center">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
                <User className="h-6 w-6 text-ink-400" />
              </div>
              <div className="text-sm text-ink-600 font-medium">{tt("Sélectionne un employé pour gérer ses éléments")}</div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Counter label={tt("Ajouts (rappels)")} value={formatFcfa(totals.additions)} tone="emerald" />
                <Counter label={tt("Retenues / avances")} value={formatFcfa(totals.deductions)} tone="rose" />
                <Counter label={tt("Solde net")} value={formatFcfa(totals.net)} tone={totals.net >= 0 ? 'ink' : 'amber'} />
              </div>

              <div className="panel overflow-hidden">
                {loadingEls ? (
                  <div className="py-12 text-center"><Spinner className="h-5 w-5 inline" /></div>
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
                          <th>{tt("Type")}</th><th>{tt("Libellé")}</th><th>{tt("Montant")}</th>
                          <th>{tt("Nature")}</th><th>{tt("Créé le")}</th><th aria-label={tt("Actions")} />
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
      {showAdd && selectedEmp && (
        <AddElementModal
          employe={selectedEmp}
          periode={periode}
          onClose={() => setShowAdd(false)}
          onSaved={async (created) => { handleElementAdded(created); setShowAdd(false); await fetchElements(); }}
        />
      )}
    </div>
  );
}

function AddElementModal({
  employe, periode, onClose, onSaved,
}: { employe: any; periode: string; onClose: () => void; onSaved: (created: any) => void | Promise<void> }) {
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
      const created = await addElementPaie(employe.id, periode, { ...data, montant: Number(data.montant) });
      toast.success(tt("Élément ajouté"));
      await onSaved(created);
    } catch (e: any) {
      toast.error(e?.message ?? tt("Erreur ajout"));
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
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
    </div>,
    document.body
  );
}

function Avatar({ emp }: { emp: any }) {
  const initials = `${emp.nom?.[0] ?? ''}${emp.prenom?.[0] ?? ''}`.toUpperCase() || '?';
  const src = emp.avatar_url || (emp.photo_b64 ? `data:image/png;base64,${emp.photo_b64}` : undefined);
  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-ink-100 font-mono text-sm font-bold text-ink-700 border border-ink-200 shadow-flat">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   COMMUNS (Counter, BackLink)
   ════════════════════════════════════════════════════════════════════════ */

function Counter({
  label, value, tone,
}: { label: string; value: string | number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
  const tones = {
    ink: { border: '#D9D6C6', dot: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', text: '#2F2D24' },
    emerald: { border: '#A7F3D0', dot: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', text: '#065F46' },
    amber: { border: '#FDE68A', dot: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', text: '#92400E' },
    rose: { border: '#FECACA', dot: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', text: '#991B1B' },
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