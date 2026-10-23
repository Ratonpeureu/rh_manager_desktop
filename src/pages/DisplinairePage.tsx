import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Plus, Trash2, X, Search, User, RefreshCw,
  Gavel, FileWarning, ShieldAlert, CalendarX, LayoutDashboard,
  Send, CheckCircle2, XCircle, Scale, Clock, AlertTriangle,
  MessageSquareWarning, Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  discDemandesList, discDemandeCreer, discDemandeDetail,
  discDemandeDecider, discDemandesMarquerIgnorees,
  discSanctionsList, discSanctionCreer, discSanctionDetail,
  discSanctionAnnuler, discSanctionMarquerAppliquee,
  discSanctionRecoursDecider,
  discJoursMap, discTableauDeBord,
  type DemandeRH, type SanctionAppliquee, type JourMiseAPied,
  type TableauDeBordDisciplinaire, type CreerDemandeRHPayload,
  type SanctionDirectePayload, type DeciderSuitePayload,
  type SanctionData, type DeciderRecoursPayload,
} from '@/lib/api_routes/displinaire_api';
import { getEmployes } from '@/lib/api_routes/emp_api'

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';

/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */

function currentPeriode() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function formatFcfa(n: any) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('fr-FR').format(Math.round(Number(n))) + ' F';
}
function formatNum(n: any) {
  if (n === null || n === undefined) return '—';
  return new Intl.NumberFormat('fr-FR').format(Number(n));
}
function shortDate(s?: string | null) {
  if (!s) return '—';
  return String(s).slice(0, 10);
}

const TYPES_DEMANDE = [
  { v: 'justification_absence', l: "Justification d'absence" },
  { v: 'justification_retard', l: 'Justification de retard' },
  { v: 'demande_explication', l: "Demande d'explication" },
  { v: 'avertissement', l: 'Avertissement' },
  { v: 'mise_en_demeure', l: 'Mise en demeure' },
  { v: 'autre', l: 'Autre' },
];
const TYPES_SANCTION = [
  { v: 'avertissement_ecrit', l: 'Avertissement écrit' },
  { v: 'blâme', l: 'Blâme' },
  { v: 'mise_a_pied', l: 'Mise à pied' },
  { v: 'retenue_salaire', l: 'Retenue sur salaire' },
  { v: 'licenciement', l: 'Licenciement' },
  { v: 'autre', l: 'Autre' },
];
const MODES_RETENUE = [
  { v: '', l: '— Aucune retenue —' },
  { v: 'fixe', l: 'Fixe (FCFA)' },
  { v: 'pourcentage', l: 'Pourcentage du brut' },
  { v: 'prorata_jours', l: 'Prorata jours (mise à pied)' },
  { v: 'horaire', l: 'Horaire' },
];
const STATUTS_DEMANDE = ['', 'en_attente', 'repondu', 'ignore', 'action_rh', 'cloture'];
const STATUTS_SANCTION = ['', 'notifiee', 'en_attente_paie', 'appliquee', 'annulee'];

function demandeTypeLabel(v?: string) { return TYPES_DEMANDE.find(t => t.v === v)?.l ?? v ?? '—'; }
function sanctionTypeLabel(v?: string) { return TYPES_SANCTION.find(t => t.v === v)?.l ?? v ?? '—'; }

/* ════════════════════════════════════════════════════════════════════════
   PAGE PRINCIPALE — 4 onglets
   ════════════════════════════════════════════════════════════════════════ */

type Tab = 'tdb' | 'demandes' | 'sanctions' | 'map';

export default function DisciplinairePage() {
  const [tab, setTab] = useState<Tab>('tdb');

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <BackLink to="/app" label="Retour au tableau de bord" />

      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn active={tab === 'tdb'} onClick={() => setTab('tdb')} icon={LayoutDashboard} label="Tableau de bord" />
        <TabBtn active={tab === 'demandes'} onClick={() => setTab('demandes')} icon={FileWarning} label="Demandes RH" />
        <TabBtn active={tab === 'sanctions'} onClick={() => setTab('sanctions')} icon={Gavel} label="Sanctions" />
        <TabBtn active={tab === 'map'} onClick={() => setTab('map')} icon={CalendarX} label="Jours de mise à pied" />
      </div>

      {tab === 'tdb' && <TableauDeBordSection />}
      {tab === 'demandes' && <DemandesSection />}
      {tab === 'sanctions' && <SanctionsSection />}
      {tab === 'map' && <MapSection />}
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
   1) TABLEAU DE BORD
   ════════════════════════════════════════════════════════════════════════ */

function TableauDeBordSection() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TableauDeBordDisciplinaire | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await discTableauDeBord();
      setData(r);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  if (loading) return <LoadingBlock label="Chargement du tableau de bord…" />;
  if (!data) {
    return (
      <div className="panel py-20 text-center">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
          <LayoutDashboard className="h-6 w-6 text-ink-400" />
        </div>
        <div className="text-sm text-ink-600 font-medium">Aucune donnée disponible</div>
      </div>
    );
  }

  const d = data.demandes;
  const s = data.sanctions;
  const m = data.jours_mise_a_pied;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Disciplinaire · Vue consolidée"
        title="Tableau"
        highlight="de bord"
        subtitle="Synthèse des demandes, sanctions et jours de mise à pied de l'entreprise. Lecture seule."
        glow="rgba(168,50,63,0.4)"
        icon={LayoutDashboard}
        actions={
          <Button onClick={refresh} disabled={loading} className="btn-outline">
            <RefreshCw className="h-4 w-4" strokeWidth={2.6} /> Actualiser
          </Button>
        }
      />

      <SectionNum number="A" title="Demandes RH" tone="amber" icon={FileWarning}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Counter label="Total" value={formatNum(d.total)} tone="ink" />
          <Counter label="En attente" value={formatNum(d.en_attente)} tone="amber" />
          <Counter label="Répondu" value={formatNum(d.repondu)} tone="emerald" />
          <Counter label="Ignoré" value={formatNum(d.ignore)} tone="rose" />
          <Counter label="Clôturé" value={formatNum(d.cloture)} tone="ink" />
        </div>
      </SectionNum>

      <SectionNum number="B" title="Sanctions" tone="rose" icon={Gavel}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Counter label="Total" value={formatNum(s.total)} tone="ink" />
          <Counter label="En attente paie" value={formatNum(s.en_attente_paie)} tone="amber" />
          <Counter label="Appliquées" value={formatNum(s.appliquees)} tone="emerald" />
          <Counter label="Annulées" value={formatNum(s.annulees)} tone="rose" />
          <Counter label="Total retenu" value={formatFcfa(s.total_retenu_fcfa)} tone="rose" />
        </div>
      </SectionNum>

      <SectionNum number="C" title="Jours de mise à pied" tone="indigo" icon={CalendarX}>
        <div className="panel p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="label-micro">Jours suspendus actifs</div>
            <span className="font-mono text-2xl font-bold text-ink-900">{formatNum(m.total_actifs)}</span>
          </div>
          {Object.keys(m.par_periode || {}).length === 0 ? (
            <div className="text-sm text-ink-500">Aucun jour de mise à pied actif.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(m.par_periode).map(([periode, dates]) => (
                <div key={periode} className="rounded-md border border-ink-200 bg-white p-3 shadow-flat">
                  <div className="label-micro mb-2">Période {periode}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {dates.map((dt) => <span key={dt} className="tag">{dt}</span>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SectionNum>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   2) DEMANDES RH
   ════════════════════════════════════════════════════════════════════════ */

function DemandesSection() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<DemandeRH[]>([]);
  const [statut, setStatut] = useState('');
  const [typeDemande, setTypeDemande] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState<DemandeRH | null>(null);
  const [decideTarget, setDecideTarget] = useState<DemandeRH | null>(null);
  const [marking, setMarking] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await discDemandesList({
        statut: statut || undefined,
        type_demande: typeDemande || undefined,
      });
      setRows(Array.isArray(r) ? r : []);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [statut, typeDemande]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleMarkIgnored = async () => {
    setMarking(true);
    try {
      const res = await discDemandesMarquerIgnorees();
      toast.success(`${res.demandes_marquees_ignorees} demande(s) marquée(s) ignorée(s)`);
      await refresh();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur');
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Disciplinaire · Demandes RH"
        title="Demandes"
        highlight="formelles"
        subtitle="Justifications, explications, avertissements et mises en demeure adressés aux employés."
        glow="rgba(245,158,11,0.45)"
        icon={FileWarning}
        actions={
          <>
            <Button onClick={handleMarkIgnored} disabled={marking} className="btn-outline">
              {marking ? <Spinner className="h-4 w-4" /> : <Clock className="h-4 w-4" strokeWidth={2.6} />}
              Marquer ignorées
            </Button>
            <Button onClick={() => setShowCreate(true)} className="btn-accent">
              <Plus className="h-4 w-4" strokeWidth={2.6} /> Nouvelle demande
            </Button>
          </>
        }
      />

      <section className="panel p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end animate-slide-up">
        <Field label="Statut" className="sm:w-[200px]">
          <select value={statut} onChange={(e) => setStatut(e.target.value)} className="input-base">
            {STATUTS_DEMANDE.map((v) => (
              <option key={v} value={v}>{v === '' ? '— Tous —' : v}</option>
            ))}
          </select>
        </Field>
        <Field label="Type" className="sm:w-[240px]">
          <select value={typeDemande} onChange={(e) => setTypeDemande(e.target.value)} className="input-base">
            <option value="">— Tous —</option>
            {TYPES_DEMANDE.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </Field>
        <Button onClick={refresh} disabled={loading} className="btn-outline">
          {loading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" strokeWidth={2.6} />}
          Actualiser
        </Button>
      </section>

      {loading ? (
        <LoadingBlock label="Chargement des demandes…" />
      ) : rows.length === 0 ? (
        <EmptyState icon={FileWarning} title="Aucune demande" text="Aucune demande ne correspond aux filtres." />
      ) : (
        <div className="panel overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Type</th><th>Objet</th><th>Statut</th>
                  <th>Échéance</th><th>Créée le</th><th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><span className="tag">{demandeTypeLabel(r.type_demande)}</span></td>
                    <td className="font-medium max-w-[280px] truncate">{r.objet || '—'}</td>
                    <td><DemandeStatutBadge statut={r.statut} /></td>
                    <td className="text-[12px] text-ink-500">{shortDate(r.date_limite_reponse)}</td>
                    <td className="text-[12px] text-ink-500">{shortDate(r.created_at)}</td>
                    <td className="text-right whitespace-nowrap">
                      <button
                        onClick={() => setDetail(r)}
                        className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 underline-offset-4 decoration-accent-500 decoration-2 hover:underline mr-3"
                      >Détail</button>
                      {(r.statut === 'en_attente' || r.statut === 'repondu' || r.statut === 'ignore') && (
                        <button
                          onClick={() => setDecideTarget(r)}
                          className="text-[11px] font-semibold text-accent-700 hover:text-accent-800 underline-offset-4 decoration-accent-500 decoration-2 hover:underline"
                        >Décider</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && (
        <CreerDemandeModal onClose={() => setShowCreate(false)} onSaved={async () => { setShowCreate(false); await refresh(); }} />
      )}
      {detail && (
        <DemandeDetailModal demande={detail} onClose={() => setDetail(null)} />
      )}
      {decideTarget && (
        <DeciderDemandeModal
          demande={decideTarget}
          onClose={() => setDecideTarget(null)}
          onSaved={async () => { setDecideTarget(null); await refresh(); }}
        />
      )}
    </div>
  );
}

function DemandeStatutBadge({ statut }: { statut: string }) {
  if (statut === 'cloture') return <span className="tag-success">Clôturé</span>;
  if (statut === 'repondu') return <span className="tag-accent">Répondu</span>;
  if (statut === 'en_attente') return <span className="tag">En attente</span>;
  if (statut === 'action_rh') return <span className="tag-accent">Action RH</span>;
  if (statut === 'ignore') return <span className="tag-danger">Ignoré</span>;
  return <span className="tag">{statut}</span>;
}

function CreerDemandeModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [employes, setEmployes] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<CreerDemandeRHPayload>({
    employe_id: '',
    type_demande: 'justification_absence',
    objet: '',
    message: '',
    delai_reponse_jours: 3,
    notifie_email: true,
  });
  const set = (k: keyof CreerDemandeRHPayload, v: any) => setData((d) => ({ ...d, [k]: v }));

  useEffect(() => {
    (async () => {
      try { const e = await getEmployes(true); setEmployes(Array.isArray(e) ? e : []); }
      catch (e: any) { toast.error(e?.message ?? 'Erreur chargement employés'); }
    })();
  }, []);

  const filtered = useMemo(() => {
    const s = search.toLowerCase().trim();
    const base = employes;
    if (!s) return base.slice(0, 50);
    return base.filter((e: any) =>
      `${e.nom ?? ''} ${e.prenom ?? ''} ${e.matricule ?? ''}`.toLowerCase().includes(s)
    ).slice(0, 50);
  }, [employes, search]);

  const handleSave = async () => {
    if (!data.employe_id) { toast.error('Sélectionne un employé'); return; }
    if (!data.objet.trim()) { toast.error('Objet obligatoire'); return; }
    if (!data.message.trim()) { toast.error('Message obligatoire'); return; }
    setBusy(true);
    try {
      await discDemandeCreer(data);
      toast.success('Demande créée');
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur création');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      icon={Send}
      eyebrow="Nouvelle demande"
      title="Demande RH → employé"
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">Annuler</Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" strokeWidth={2.6} />} Envoyer
          </Button>
        </>
      }
    >
      <Field label="Employé concerné *">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom, prénom, matricule…" className="pl-9" />
        </div>
        <div className="max-h-[180px] overflow-y-auto rounded-md border border-ink-200 bg-white p-1.5 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-4 text-center text-sm text-ink-500">Aucun employé</div>
          ) : filtered.map((e: any) => {
            const active = data.employe_id === e.id;
            return (
              <button
                key={e.id}
                onClick={() => set('employe_id', e.id)}
                className="w-full text-left p-2 rounded-md border transition-all flex items-center gap-2.5"
                style={{
                  borderColor: active ? '#F5C518' : '#D9D6C6',
                  background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                }}
              >
                <span className="h-8 w-8 shrink-0 rounded-md bg-ink-100 border border-ink-200 flex items-center justify-center font-mono text-[11px] font-bold text-ink-700">
                  {`${e.nom?.[0] ?? ''}${e.prenom?.[0] ?? ''}`.toUpperCase() || '?'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-ink-900">{e.nom} {e.prenom}</div>
                  <div className="font-mono text-[10px] text-ink-500">{e.matricule}</div>
                </div>
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Type de demande *">
        <select value={data.type_demande} onChange={(e) => set('type_demande', e.target.value)} className="input-base">
          {TYPES_DEMANDE.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select>
      </Field>
      <Field label="Objet *">
        <Input value={data.objet} onChange={(e) => set('objet', e.target.value)} placeholder="Ex : Absence non justifiée du 01/06/2026" />
      </Field>
      <Field label="Message *">
        <textarea
          value={data.message}
          onChange={(e) => set('message', e.target.value)}
          rows={4}
          className="input-base w-full"
          placeholder="Corps de la lettre adressée à l'employé…"
        />
      </Field>
      <Field label="Délai de réponse (jours ouvrés)">
        <Input type="number" min={1} max={30} value={data.delai_reponse_jours ?? 3}
          onChange={(e) => set('delai_reponse_jours', e.target.value === '' ? 3 : Number(e.target.value))} />
      </Field>
      <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
        <input type="checkbox" checked={!!data.notifie_email} onChange={(e) => set('notifie_email', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
        <div>
          <div className="text-sm font-semibold text-ink-900">Notifier par email interne</div>
          <div className="text-[11px] text-ink-500">Un email est envoyé à l'employé à la création.</div>
        </div>
      </label>
    </ModalShell>
  );
}

function DemandeDetailModal({ demande, onClose }: { demande: DemandeRH; onClose: () => void }) {
  const [full, setFull] = useState<DemandeRH | null>(demande);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const d = await discDemandeDetail(demande.id);
        if (!cancelled) setFull(d);
      } catch { /* on garde la version liste */ }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [demande.id]);

  const d = full || demande;

  return (
    <ModalShell
      onClose={onClose}
      icon={FileWarning}
      eyebrow={demandeTypeLabel(d.type_demande)}
      title={d.objet || 'Demande'}
      footer={<Button onClick={onClose} className="btn-ghost">Fermer</Button>}
    >
      {loading ? (
        <div className="py-8 flex justify-center"><Spinner /></div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <DemandeStatutBadge statut={d.statut} />
            <span className="tag">Échéance {shortDate(d.date_limite_reponse)}</span>
            <span className="tag">Créée le {shortDate(d.created_at)}</span>
          </div>

          <DetailBlock label="Message">{d.message || '—'}</DetailBlock>

          {d.contexte && Object.keys(d.contexte).length > 0 && (
            <DetailBlock label="Contexte">
              <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap">{JSON.stringify(d.contexte, null, 2)}</pre>
            </DetailBlock>
          )}

          {d.reponse_employe && (
            <DetailBlock label={`Réponse de l'employé · ${shortDate(d.date_reponse)}`}>{d.reponse_employe}</DetailBlock>
          )}

          {d.decision_rh && (
            <DetailBlock label="Décision RH">
              <div className="flex items-center gap-2 mb-1">
                <span className="tag-accent">{d.decision_rh}</span>
              </div>
              {d.note_decision_rh && <div className="text-sm text-ink-700">{d.note_decision_rh}</div>}
            </DetailBlock>
          )}
        </div>
      )}
    </ModalShell>
  );
}

function DeciderDemandeModal({ demande, onClose, onSaved }: { demande: DemandeRH; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [decision, setDecision] = useState<'sans_suite' | 'accepte' | 'sanction_appliquee'>('sans_suite');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [sanction, setSanction] = useState<SanctionData>({
    type_sanction: 'avertissement_ecrit',
    libelle: '',
    motif: '',
    periode_paie: currentPeriode(),
    mode_retenue: '',
    effet_paie: false,
    effet_planning: false,
  });

  const handleSave = async () => {
    const payload: DeciderSuitePayload = { decision, note_decision: note || null };
    if (decision === 'sanction_appliquee') {
      if (!sanction.libelle.trim()) { toast.error('Libellé de la sanction obligatoire'); return; }
      payload.sanction_data = normalizeSanction(sanction);
    }
    setBusy(true);
    try {
      await discDemandeDecider(demande.id, payload);
      toast.success('Décision enregistrée');
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur décision');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      icon={Scale}
      eyebrow={`Décision · ${demandeTypeLabel(demande.type_demande)}`}
      title={demande.objet || 'Décision RH'}
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">Annuler</Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" strokeWidth={2.6} />} Valider
          </Button>
        </>
      }
    >
      <Field label="Décision *">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <DecisionTile active={decision === 'sans_suite'} onClick={() => setDecision('sans_suite')} icon={XCircle} label="Sans suite" />
          <DecisionTile active={decision === 'accepte'} onClick={() => setDecision('accepte')} icon={CheckCircle2} label="Accepté" />
          <DecisionTile active={decision === 'sanction_appliquee'} onClick={() => setDecision('sanction_appliquee')} icon={Gavel} label="Sanction" />
        </div>
      </Field>

      <Field label="Note de décision">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="input-base w-full" placeholder="Commentaire RH (optionnel)…" />
      </Field>

      {decision === 'sanction_appliquee' && (
        <div className="rounded-md border border-accent-300 bg-accent-50/40 p-4 space-y-4">
          <div className="label-micro flex items-center gap-1.5"><Gavel className="h-3 w-3 text-accent-600" /> Détail de la sanction</div>
          <SanctionFields value={sanction} onChange={setSanction} hideEmploye />
        </div>
      )}
    </ModalShell>
  );
}

function DecisionTile({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: any; label: string }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center justify-center gap-2 h-11 rounded-md text-sm font-semibold transition-all border"
      style={{
        background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
        borderColor: active ? '#F5C518' : '#D9D6C6',
        color: '#2F2D24',
        boxShadow: active ? '0 2px 8px -2px rgba(245,197,24,0.35)' : undefined,
      }}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} /> {label}
    </button>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   3) SANCTIONS
   ════════════════════════════════════════════════════════════════════════ */

function SanctionsSection() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<SanctionAppliquee[]>([]);
  const [statut, setStatut] = useState('');
  const [typeSanction, setTypeSanction] = useState('');
  const [periode, setPeriode] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [detail, setDetail] = useState<SanctionAppliquee | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await discSanctionsList({
        statut: statut || undefined,
        type_sanction: typeSanction || undefined,
        periode_paie: periode || undefined,
      });
      setRows(Array.isArray(r) ? r : []);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [statut, typeSanction, periode]);

  useEffect(() => { refresh(); }, [refresh]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Disciplinaire · Sanctions"
        title="Sanctions"
        highlight="appliquées"
        subtitle="Avertissements, mises à pied et retenues sur salaire."
        glow="rgba(239,68,68,0.4)"
        icon={Gavel}
        actions={
          <Button onClick={() => setShowCreate(true)} className="btn-accent">
            <Plus className="h-4 w-4" strokeWidth={2.6} /> Nouvelle sanction
          </Button>
        }
      />

      <section className="panel p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end animate-slide-up">
        <Field label="Statut" className="sm:w-[180px]">
          <select value={statut} onChange={(e) => setStatut(e.target.value)} className="input-base">
            {STATUTS_SANCTION.map((v) => <option key={v} value={v}>{v === '' ? '— Tous —' : v}</option>)}
          </select>
        </Field>
        <Field label="Type" className="sm:w-[220px]">
          <select value={typeSanction} onChange={(e) => setTypeSanction(e.target.value)} className="input-base">
            <option value="">— Tous —</option>
            {TYPES_SANCTION.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </Field>
        <Field label="Période" className="sm:w-[140px]">
          <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="AAAA-MM" />
        </Field>
        <Button onClick={refresh} disabled={loading} className="btn-outline">
          {loading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" strokeWidth={2.6} />}
          Actualiser
        </Button>
      </section>

      {loading ? (
        <LoadingBlock label="Chargement des sanctions…" />
      ) : rows.length === 0 ? (
        <EmptyState icon={Gavel} title="Aucune sanction" text="Aucune sanction ne correspond aux filtres." />
      ) : (
        <div className="panel overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Type</th><th>Libellé</th><th>Statut</th>
                  <th>Période</th><th>Retenue</th><th>Créée le</th><th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><span className="tag">{sanctionTypeLabel(r.type_sanction)}</span></td>
                    <td className="font-medium max-w-[240px] truncate">{r.libelle || '—'}</td>
                    <td><SanctionStatutBadge statut={r.statut} /></td>
                    <td className="text-[12px] text-ink-500">{r.periode_paie || '—'}</td>
                    <td className="num font-mono font-semibold">{formatFcfa(r.montant_retenue_calcule)}</td>
                    <td className="text-[12px] text-ink-500">{shortDate(r.created_at)}</td>
                    <td className="text-right">
                      <button
                        onClick={() => setDetail(r)}
                        className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 underline-offset-4 decoration-accent-500 decoration-2 hover:underline"
                      >Détail</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && (
        <CreerSanctionModal onClose={() => setShowCreate(false)} onSaved={async () => { setShowCreate(false); await refresh(); }} />
      )}
      {detail && (
        <SanctionDetailModal
          sanction={detail}
          onClose={() => setDetail(null)}
          onChanged={async () => { setDetail(null); await refresh(); }}
        />
      )}
    </div>
  );
}

function SanctionStatutBadge({ statut }: { statut: string }) {
  if (statut === 'appliquee') return <span className="tag-success">Appliquée</span>;
  if (statut === 'en_attente_paie') return <span className="tag-accent">En attente paie</span>;
  if (statut === 'notifiee') return <span className="tag">Notifiée</span>;
  if (statut === 'annulee') return <span className="tag-danger">Annulée</span>;
  return <span className="tag">{statut}</span>;
}

function normalizeSanction(s: SanctionData): SanctionData {
  const out: SanctionData = {
    type_sanction: s.type_sanction,
    libelle: s.libelle,
    motif: s.motif || '',
    periode_paie: s.periode_paie || null,
    mode_retenue: s.mode_retenue || null,
    effet_paie: !!s.effet_paie,
    effet_planning: !!s.effet_planning,
  };
  if (s.dates_mise_a_pied && s.dates_mise_a_pied.length) out.dates_mise_a_pied = s.dates_mise_a_pied;
  if (s.mode_retenue === 'fixe') out.montant_retenue = s.montant_retenue ?? null;
  if (s.mode_retenue === 'pourcentage') out.pourcentage_retenue = s.pourcentage_retenue ?? null;
  if (s.mode_retenue === 'horaire') out.nb_heures_retenue = s.nb_heures_retenue ?? null;
  return out;
}

function SanctionFields({
  value, onChange, hideEmploye = false,
  employes, search, setSearch,
}: {
  value: SanctionData & { employe_id?: string };
  onChange: (v: any) => void;
  hideEmploye?: boolean;
  employes?: any[];
  search?: string;
  setSearch?: (s: string) => void;
}) {
  const set = (k: string, v: any) => onChange((d: any) => ({ ...d, [k]: v }));
  const [datesText, setDatesText] = useState((value.dates_mise_a_pied || []).join(', '));

  const filtered = useMemo(() => {
    if (!employes) return [];
    const s = (search || '').toLowerCase().trim();
    if (!s) return employes.slice(0, 50);
    return employes.filter((e: any) =>
      `${e.nom ?? ''} ${e.prenom ?? ''} ${e.matricule ?? ''}`.toLowerCase().includes(s)
    ).slice(0, 50);
  }, [employes, search]);

  return (
    <>
      {!hideEmploye && employes && (
        <Field label="Employé concerné *">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input value={search} onChange={(e) => setSearch?.(e.target.value)} placeholder="Nom, prénom, matricule…" className="pl-9" />
          </div>
          <div className="max-h-[160px] overflow-y-auto rounded-md border border-ink-200 bg-white p-1.5 space-y-1">
            {filtered.length === 0 ? (
              <div className="py-4 text-center text-sm text-ink-500">Aucun employé</div>
            ) : filtered.map((e: any) => {
              const active = value.employe_id === e.id;
              return (
                <button
                  key={e.id}
                  onClick={() => set('employe_id', e.id)}
                  className="w-full text-left p-2 rounded-md border transition-all flex items-center gap-2.5"
                  style={{
                    borderColor: active ? '#F5C518' : '#D9D6C6',
                    background: active ? 'linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)' : '#FFFFFF',
                  }}
                >
                  <span className="h-8 w-8 shrink-0 rounded-md bg-ink-100 border border-ink-200 flex items-center justify-center font-mono text-[11px] font-bold text-ink-700">
                    {`${e.nom?.[0] ?? ''}${e.prenom?.[0] ?? ''}`.toUpperCase() || '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink-900">{e.nom} {e.prenom}</div>
                    <div className="font-mono text-[10px] text-ink-500">{e.matricule}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Field>
      )}

      <Field label="Type de sanction *">
        <select value={value.type_sanction} onChange={(e) => set('type_sanction', e.target.value)} className="input-base">
          {TYPES_SANCTION.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select>
      </Field>
      <Field label="Libellé *">
        <Input value={value.libelle} onChange={(e) => set('libelle', e.target.value)} placeholder="Ex : Avertissement — retards répétés" />
      </Field>
      <Field label="Motif">
        <textarea value={value.motif ?? ''} onChange={(e) => set('motif', e.target.value)} rows={2} className="input-base w-full" placeholder="Motif détaillé…" />
      </Field>
      <Field label="Période de paie (mois de déduction)">
        <Input value={value.periode_paie ?? ''} onChange={(e) => set('periode_paie', e.target.value)} placeholder="AAAA-MM" />
      </Field>

      <Field label="Dates de mise à pied (séparées par des virgules)">
        <Input
          value={datesText}
          onChange={(e) => {
            setDatesText(e.target.value);
            const arr = e.target.value.split(',').map((d) => d.trim()).filter(Boolean);
            set('dates_mise_a_pied', arr);
          }}
          placeholder="2026-06-10, 2026-06-11"
        />
      </Field>

      <Field label="Mode de retenue">
        <select value={value.mode_retenue ?? ''} onChange={(e) => set('mode_retenue', e.target.value)} className="input-base">
          {MODES_RETENUE.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
        </select>
      </Field>

      {value.mode_retenue === 'fixe' && (
        <Field label="Montant fixe (FCFA)">
          <Input type="number" value={value.montant_retenue ?? ''} onChange={(e) => set('montant_retenue', e.target.value === '' ? null : Number(e.target.value))} />
        </Field>
      )}
      {value.mode_retenue === 'pourcentage' && (
        <Field label="Pourcentage du brut (%)">
          <Input type="number" step="0.01" value={value.pourcentage_retenue ?? ''} onChange={(e) => set('pourcentage_retenue', e.target.value === '' ? null : Number(e.target.value))} />
        </Field>
      )}
      {value.mode_retenue === 'horaire' && (
        <Field label="Nombre d'heures à retenir">
          <Input type="number" step="0.01" value={value.nb_heures_retenue ?? ''} onChange={(e) => set('nb_heures_retenue', e.target.value === '' ? null : Number(e.target.value))} />
        </Field>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
          <input type="checkbox" checked={!!value.effet_paie} onChange={(e) => set('effet_paie', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
          <div>
            <div className="text-sm font-semibold text-ink-900">Effet paie</div>
            <div className="text-[11px] text-ink-500">Crée une retenue sur le bulletin de la période.</div>
          </div>
        </label>
        <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
          <input type="checkbox" checked={!!value.effet_planning} onChange={(e) => set('effet_planning', e.target.checked)} className="mt-1 h-4 w-4 accent-accent-500" />
          <div>
            <div className="text-sm font-semibold text-ink-900">Effet planning</div>
            <div className="text-[11px] text-ink-500">Enregistre les jours de mise à pied.</div>
          </div>
        </label>
      </div>
    </>
  );
}

function CreerSanctionModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [employes, setEmployes] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<SanctionDirectePayload>({
    employe_id: '',
    type_sanction: 'avertissement_ecrit',
    libelle: '',
    motif: '',
    periode_paie: currentPeriode(),
    mode_retenue: '',
    effet_paie: false,
    effet_planning: false,
    notifie_email: true,
  });

  useEffect(() => {
    (async () => {
      try { const e = await getEmployes(true); setEmployes(Array.isArray(e) ? e : []); }
      catch (e: any) { toast.error(e?.message ?? 'Erreur chargement employés'); }
    })();
  }, []);

  const handleSave = async () => {
    if (!data.employe_id) { toast.error('Sélectionne un employé'); return; }
    if (!data.libelle.trim()) { toast.error('Libellé obligatoire'); return; }
    const norm = normalizeSanction(data as SanctionData);
    const payload: SanctionDirectePayload = {
      ...norm,
      employe_id: data.employe_id,
      notifie_email: data.notifie_email,
    };
    setBusy(true);
    try {
      await discSanctionCreer(payload);
      toast.success('Sanction appliquée');
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur création');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      icon={ShieldAlert}
      eyebrow="Nouvelle sanction"
      title="Sanction disciplinaire"
      footer={
        <>
          <Button onClick={onClose} className="btn-ghost">Annuler</Button>
          <Button onClick={handleSave} disabled={busy} className="btn-primary">
            {busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" strokeWidth={2.6} />} Appliquer
          </Button>
        </>
      }
    >
      <SanctionFields
        value={data}
        onChange={setData as any}
        employes={employes}
        search={search}
        setSearch={setSearch}
      />
      <label className="flex items-start gap-3 p-3 rounded-md border border-ink-200 bg-white shadow-flat cursor-pointer">
        <input type="checkbox" checked={!!data.notifie_email} onChange={(e) => setData((d) => ({ ...d, notifie_email: e.target.checked }))} className="mt-1 h-4 w-4 accent-accent-500" />
        <div>
          <div className="text-sm font-semibold text-ink-900">Notifier par email interne</div>
          <div className="text-[11px] text-ink-500">L'employé reçoit une notification de la sanction.</div>
        </div>
      </label>
    </ModalShell>
  );
}

function SanctionDetailModal({ sanction, onClose, onChanged }: { sanction: SanctionAppliquee; onClose: () => void; onChanged: () => void | Promise<void> }) {
  const [full, setFull] = useState<SanctionAppliquee | null>(sanction);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [annulNote, setAnnulNote] = useState('');
  const [recoursDecision, setRecoursDecision] = useState<'maintenu' | 'annule' | 'allege'>('maintenu');
  const [recoursNote, setRecoursNote] = useState('');
  const [nouveauMontant, setNouveauMontant] = useState('');

  const reload = useCallback(async () => {
    try { const s = await discSanctionDetail(sanction.id); setFull(s); }
    catch { /* garde version liste */ }
  }, [sanction.id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try { const s = await discSanctionDetail(sanction.id); if (!cancelled) setFull(s); }
      catch { /* */ }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [sanction.id]);

  const s = full || sanction;

  const handleAnnuler = async () => {
    if (!confirm('Annuler cette sanction ?')) return;
    setBusy(true);
    try { await discSanctionAnnuler(s.id, annulNote || null); toast.success('Sanction annulée'); await onChanged(); }
    catch (e: any) { toast.error(e?.message ?? 'Erreur'); }
    finally { setBusy(false); }
  };

  const handleMarquerAppliquee = async () => {
    setBusy(true);
    try { await discSanctionMarquerAppliquee(s.id); toast.success('Sanction marquée appliquée'); await onChanged(); }
    catch (e: any) { toast.error(e?.message ?? 'Erreur'); }
    finally { setBusy(false); }
  };

  const handleRecours = async () => {
    const payload: DeciderRecoursPayload = { decision: recoursDecision, note: recoursNote || null };
    if (recoursDecision === 'allege') {
      if (!nouveauMontant) { toast.error('Nouveau montant requis'); return; }
      payload.nouveau_montant = Number(nouveauMontant);
    }
    setBusy(true);
    try { await discSanctionRecoursDecider(s.id, payload); toast.success('Recours statué'); await reload(); await onChanged(); }
    catch (e: any) { toast.error(e?.message ?? 'Erreur'); }
    finally { setBusy(false); }
  };

  return (
    <ModalShell
      onClose={onClose}
      icon={Gavel}
      eyebrow={sanctionTypeLabel(s.type_sanction)}
      title={s.libelle || 'Sanction'}
      footer={<Button onClick={onClose} className="btn-ghost">Fermer</Button>}
    >
      {loading ? (
        <div className="py-8 flex justify-center"><Spinner /></div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <SanctionStatutBadge statut={s.statut} />
            {s.periode_paie && <span className="tag">Période {s.periode_paie}</span>}
            <span className="tag">Créée le {shortDate(s.created_at)}</span>
          </div>

          {s.motif && <DetailBlock label="Motif">{s.motif}</DetailBlock>}

          <div className="grid grid-cols-2 gap-3">
            <Counter label="Jours mise à pied" value={formatNum(s.nb_jours_mise_a_pied)} tone="ink" />
            <Counter label="Retenue calculée" value={formatFcfa(s.montant_retenue_calcule)} tone="rose" />
          </div>

          {s.dates_mise_a_pied && s.dates_mise_a_pied.length > 0 && (
            <DetailBlock label="Dates de mise à pied">
              <div className="flex flex-wrap gap-1.5">{s.dates_mise_a_pied.map((dt) => <span key={dt} className="tag">{dt}</span>)}</div>
            </DetailBlock>
          )}

          {s.recours_employe && (
            <DetailBlock label={`Recours de l'employé · ${shortDate(s.date_recours)}`}>
              {s.recours_employe}
              {s.decision_recours && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="tag-accent">{s.decision_recours}</span>
                  {s.note_recours_rh && <span className="text-[12px] text-ink-600">{s.note_recours_rh}</span>}
                </div>
              )}
            </DetailBlock>
          )}

          {/* Actions RH — uniquement si la sanction n'est pas annulée */}
          {s.statut !== 'annulee' && (
            <div className="space-y-4 pt-2 border-t border-ink-200">
              {/* Statuer sur le recours */}
              <div className="rounded-md border border-ink-200 bg-white p-4 space-y-3">
                <div className="label-micro flex items-center gap-1.5"><Scale className="h-3 w-3 text-accent-600" /> Statuer sur le recours</div>
                <div className="grid grid-cols-3 gap-2">
                  <DecisionTile active={recoursDecision === 'maintenu'} onClick={() => setRecoursDecision('maintenu')} icon={CheckCircle2} label="Maintenu" />
                  <DecisionTile active={recoursDecision === 'annule'} onClick={() => setRecoursDecision('annule')} icon={Ban} label="Annuler" />
                  <DecisionTile active={recoursDecision === 'allege'} onClick={() => setRecoursDecision('allege')} icon={MessageSquareWarning} label="Alléger" />
                </div>
                {recoursDecision === 'allege' && (
                  <Field label="Nouveau montant (FCFA)">
                    <Input type="number" value={nouveauMontant} onChange={(e) => setNouveauMontant(e.target.value)} />
                  </Field>
                )}
                <Field label="Note">
                  <Input value={recoursNote} onChange={(e) => setRecoursNote(e.target.value)} placeholder="Commentaire RH (optionnel)…" />
                </Field>
                <Button onClick={handleRecours} disabled={busy} className="btn-accent">
                  {busy ? <Spinner className="h-4 w-4" /> : <Scale className="h-4 w-4" strokeWidth={2.6} />} Enregistrer la décision
                </Button>
              </div>

              {s.statut !== 'appliquee' && (
                <div className="rounded-md border border-ink-200 bg-white p-4 space-y-3">
                  <div className="label-micro flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3 text-emerald-600" /> Marquer comme appliquée</div>
                  <Button onClick={handleMarquerAppliquee} disabled={busy} className="btn-outline">
                    {busy ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" strokeWidth={2.6} />} Marquer appliquée
                  </Button>
                </div>
              )}

              <div className="rounded-md border border-red-200 bg-red-50/40 p-4 space-y-3">
                <div className="label-micro flex items-center gap-1.5 text-danger"><AlertTriangle className="h-3 w-3" /> Annuler la sanction</div>
                <Field label="Note d'annulation">
                  <Input value={annulNote} onChange={(e) => setAnnulNote(e.target.value)} placeholder="Raison de l'annulation (optionnel)…" />
                </Field>
                <Button onClick={handleAnnuler} disabled={busy} className="btn-danger">
                  {busy ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" strokeWidth={2.6} />} Annuler la sanction
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   4) JOURS DE MISE À PIED
   ════════════════════════════════════════════════════════════════════════ */

function MapSection() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<JourMiseAPied[]>([]);
  const [periode, setPeriode] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const r = await discJoursMap({ periode_paie: periode || undefined });
      setRows(Array.isArray(r) ? r : []);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur de chargement');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [periode]);

  useEffect(() => { refresh(); }, [refresh]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Disciplinaire · Mise à pied"
        title="Jours"
        highlight="suspendus"
        subtitle="Jours de suspension consultés par le moteur de paie et le pointage. Lecture seule."
        glow="rgba(168,85,247,0.4)"
        icon={CalendarX}
        actions={
          <div className="flex items-end gap-2">
            <Field label="Période" className="w-[140px]">
              <Input value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="AAAA-MM" />
            </Field>
            <Button onClick={refresh} disabled={loading} className="btn-outline">
              {loading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" strokeWidth={2.6} />}
              Actualiser
            </Button>
          </div>
        }
      />

      {loading ? (
        <LoadingBlock label="Chargement des jours de mise à pied…" />
      ) : rows.length === 0 ? (
        <EmptyState icon={CalendarX} title="Aucun jour de mise à pied" text="Aucun jour ne correspond aux filtres." />
      ) : (
        <div className="panel overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Date</th><th>Période</th><th>Statut</th><th>Employé</th><th>Sanction</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono font-semibold text-ink-900">{r.date_jour}</td>
                    <td className="text-[12px] text-ink-500">{r.periode_paie}</td>
                    <td>
                      {r.statut === 'suspendu'
                        ? <span className="tag-danger">Suspendu</span>
                        : <span className="tag">{r.statut}</span>}
                    </td>
                    <td className="font-mono text-[11px] text-ink-500">{r.employe_id}</td>
                    <td className="font-mono text-[11px] text-ink-500">{r.sanction_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   COMMUNS (PageHeader, SectionNum, Counter, ModalShell, BackLink, etc.)
   ════════════════════════════════════════════════════════════════════════ */

function PageHeader({
  eyebrow, title, highlight, subtitle, glow, icon: Icon, actions,
}: {
  eyebrow: string; title: string; highlight: string; subtitle: string;
  glow: string; icon: any; actions?: React.ReactNode;
}) {
  return (
    <header className="relative panel overflow-hidden animate-slide-up" style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}>
      <div className="absolute inset-0 pointer-events-none opacity-50" style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
      <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${glow} 0%, transparent 70%)` }} />
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
      <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
        <div>
          <div className="label-micro mb-3 flex items-center gap-2">
            <Icon className="h-3 w-3 text-accent-600" />
            {eyebrow}
          </div>
          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
            {title}{' '}
            <em className="not-italic relative inline-block">
              <span className="relative z-10 text-gradient-y">{highlight}</span>
              <span className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm" style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }} />
            </em>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-600">{subtitle}</p>
        </div>
        {actions && <div className="flex flex-wrap items-end gap-2">{actions}</div>}
      </div>
    </header>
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
          <div className="label-micro">Bloc {number}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{title}</div>
        </div>
      </div>
      {children}
    </section>
  );
}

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

function DetailBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-ink-200 bg-white p-3.5 shadow-flat">
      <div className="label-micro mb-1.5">{label}</div>
      <div className="text-sm text-ink-800 leading-relaxed whitespace-pre-wrap break-words">{children}</div>
    </div>
  );
}

function EmptyState({ icon: Icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <div className="panel py-16 text-center animate-fade-in">
      <div
        className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-white border-2 border-accent-300 shadow-raise mb-4"
        style={{ background: 'linear-gradient(135deg, #FFF8D6 0%, #FFFFFF 100%)' }}
      >
        <Icon className="h-7 w-7 text-accent-600" />
      </div>
      <h3 className="font-display text-2xl text-ink-900 mb-2">{title}</h3>
      <p className="text-sm text-ink-600 max-w-md mx-auto">{text}</p>
    </div>
  );
}

function ModalShell({
  onClose, icon: Icon, eyebrow, title, children, footer,
}: {
  onClose: () => void; icon: any; eyebrow: string; title: string;
  children: React.ReactNode; footer: React.ReactNode;
}) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto bg-ink-900/40 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg panel overflow-hidden animate-slide-up">
        <div className="px-6 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent flex items-center gap-3">
          <div className="h-10 w-10 rounded-md flex items-center justify-center text-white shadow-raise" style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}>
            <Icon className="h-5 w-5" strokeWidth={2.6} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="label-micro truncate">{eyebrow}</div>
            <div className="font-display text-xl text-ink-900 leading-tight truncate">{title}</div>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-md border border-ink-200 bg-white shadow-flat hover:bg-ink-50 inline-flex items-center justify-center">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">{children}</div>
        <div className="px-6 py-4 border-t border-ink-200 flex justify-end gap-2">{footer}</div>
      </div>
    </div>,
    document.body,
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