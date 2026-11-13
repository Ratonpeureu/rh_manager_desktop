import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileSignature, X, Search, RefreshCw, Eye, Download, FileText,
  ShieldCheck, History, PenLine, ChevronLeft, ChevronRight, ScanLine,
  CheckCircle2, Trash2, UploadCloud, Users, Wand2, Plus, FileCheck2,
  Settings2, Pencil, Save, Layers, Loader2, AlertTriangle, Hourglass,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getEmployes } from '@/lib/api';
import {
  listTousContrats,
  getContratDetail,
  downloadContratPdf,
  downloadContratDocx,
  viewContrat,
  printContrat,
  verifyIntegrity,
  getContratHistory,
  signerContrat,
  getSignature,
  genererContrat,
  batchGenerer,
  listTemplates,
  getTemplateDetail,
  scanTemplate,
  validateTemplate,
  deleteTemplate,
  listTypeContrats,
  createTypeContrat,
  updateTypeContrat,
  deleteTypeContrat,
  pollContratTask,
  type ContratGenereListItem,
  type ListTousContratsResponse,
  type ContratGenereDetail,
  type VerifyIntegrityResponse,
  type ContratHistoryResponse,
  type TemplateContratListItem,
  type TemplateContratDetail,
  type TypeContratOut,
  type ContratTaskState,
  type PollProgress,
} from '@/lib/api_contrat';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Field } from '@/components/ui/Field';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import TemplateDetailContrat from '@/components/TemplateDetailContrat'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';
/* ────────────────────────────────────────────────────────────────────────
   Types locaux (présentation uniquement)
   ──────────────────────────────────────────────────────────────────────── */
interface Employe {
  id: string;
  nom?: string;
  prenom?: string;
  poste?: string;
}

type Tab = 'contrats' | 'generer' | 'templates' | 'types';

const STATUTS_CONTRAT = ['brouillon', 'genere', 'signe', 'archive'] as const;
const STATUTS_TEMPLATE = ['brouillon', 'validé', 'actif', 'archive'] as const;

/* État de suivi d'une tâche async (présentation) */
type TaskPhase = 'idle' | 'pending' | 'started' | 'success' | 'error';

interface TaskTracker {
  phase: TaskPhase;
  label: string;       // étape lisible en cours
  attempt: number;     // nombre de ticks de polling
  error?: string;
}

const IDLE_TRACKER: TaskTracker = { phase: 'idle', label: '', attempt: 0 };

/* Mappe le statut backend brut → étape lisible pour le RH */
function phaseFromState(state: ContratTaskState): { phase: TaskPhase; label: string } {
  const s = (state || '').toUpperCase();
  if (s === 'SUCCESS') return { phase: 'success', label: tt("Terminé") };
  if (s === 'FAILURE') return { phase: 'error', label: tt("Échec") };
  if (s === 'STARTED') return { phase: 'started', label: tt("Traitement en cours…") };
  // PENDING / inconnu : la tâche n'est pas encore prise en charge
  return { phase: 'pending', label: tt("Démarrage…") };
}

/* ────────────────────────────────────────────────────────────────────────
   Helpers de présentation
   ──────────────────────────────────────────────────────────────────────── */
function formatDate(d?: string | null) {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(appLocale(), { day: '2-digit', month: 'short', year: 'numeric' });
}

function empLabel(e: Employe) {
  const nom = [e.prenom, e.nom].filter(Boolean).join(' ').trim();
  return nom || e.id;
}

function StatutTag({ statut }: { statut: string }) {
  const cls = statut === 'signe' || statut === 'validé' || statut === 'actif' ? 'tag-success' : 'tag';
  return <span className={cls}>{statut}</span>;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Select natif stylé comme les Inputs du site */
function Select({
  value, onChange, children, className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-9 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-accent-400 ${className}`}
    >
      {children}
    </select>
  );
}

/* État vide simple (aligné style) */
function EmptyBlock({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="py-14 text-center">
      <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border border-ink-200 shadow-raise mb-3">
        <Icon className="h-6 w-6 text-ink-400" />
      </div>
      <div className="font-display text-lg text-ink-900">{title}</div>
      <p className="mt-1 text-sm text-ink-500 max-w-sm mx-auto">{description}</p>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   INDICATEUR DE PROGRESSION D'UNE TÂCHE (remplace le spinner nu)
   Affiche les étapes : Démarrage → Traitement → Finalisation/Échec.
   ════════════════════════════════════════════════════════════════════════ */
const STEPS: { phase: TaskPhase; label: string }[] = [
  { phase: 'pending', label: tt("Démarrage") },
  { phase: 'started', label: tt("Traitement") },
  { phase: 'success', label: tt("Finalisation") },
];

function phaseRank(p: TaskPhase): number {
  switch (p) {
    case 'pending': return 0;
    case 'started': return 1;
    case 'success': return 2;
    default: return -1;
  }
}

function TaskProgress({ tracker, title }: { tracker: TaskTracker; title: string }) {
  if (tracker.phase === 'idle') return null;
  const isError = tracker.phase === 'error';
  const currentRank = phaseRank(tracker.phase);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border p-4 ${isError ? 'border-red-200 bg-red-50' : 'border-accent-200 bg-accent-50'}`}
    >
      <div className="flex items-center gap-2 mb-3">
        {isError ? (
          <AlertTriangle className="h-4 w-4 text-danger" />
        ) : tracker.phase === 'success' ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        ) : (
          <Loader2 className="h-4 w-4 text-accent-600 animate-spin" />
        )}
        <span className="text-sm font-semibold text-ink-900">{title}</span>
        <span className="ms-auto text-[11px] text-ink-500">{tracker.label}</span>
      </div>

      {isError ? (
        <p className="text-sm text-danger">{tracker.error || tt("Une erreur est survenue.")}</p>
      ) : (
        <ol className="flex items-center gap-2">
          {STEPS.map((step, i) => {
            const done = currentRank > i || tracker.phase === 'success';
            const active = currentRank === i && tracker.phase !== 'success';
            return (
              <li key={step.phase} className="flex items-center gap-2 flex-1">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold shrink-0 transition-colors
                    ${done ? 'bg-emerald-500 text-white'
                      : active ? 'bg-accent-500 text-white'
                      : 'bg-white border border-ink-200 text-ink-400'}`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : active ? <Hourglass className="h-3.5 w-3.5 animate-pulse" /> : i + 1}
                </span>
                <span className={`text-[11px] font-medium ${done ? 'text-emerald-700' : active ? 'text-ink-900' : 'text-ink-400'}`}>
                  {step.label}
                </span>
                {i < STEPS.length - 1 && (
                  <span className={`h-px flex-1 ${done ? 'bg-emerald-300' : 'bg-ink-200'}`} />
                )}
              </li>
            );
          })}
        </ol>
      )}
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PAD DE SIGNATURE (canvas → base64)
   ════════════════════════════════════════════════════════════════════════ */
function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);

  const pos = (e: React.PointerEvent) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const start = (e: React.PointerEvent) => {
    drawing.current = true;
    const ctx = canvasRef.current!.getContext('2d')!;
    const { x, y } = pos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const { x, y } = pos(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#0F0E0A';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    dirty.current = true;
  };
  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (dirty.current) onChange(canvasRef.current!.toDataURL('image/png'));
  };
  const clear = () => {
    const c = canvasRef.current!;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    dirty.current = false;
    onChange(null);
  };

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={420}
        height={140}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        className="w-full rounded-lg border border-dashed border-ink-300 bg-white touch-none cursor-crosshair"
      />
      <div className="mt-2 flex justify-end">
        <Button variant="ghost" size="sm" onClick={clear}>
          <X className="h-3.5 w-3.5" />{tt("Effacer")}</Button>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   DRAWER DÉTAIL CONTRAT
   ════════════════════════════════════════════════════════════════════════ */
function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-dashed border-ink-150 pb-1.5">
      <span className="text-sm text-ink-600">{label}</span>
      <span className="text-sm font-medium text-ink-800 text-end">{children}</span>
    </div>
  );
}

function ContratDrawer({ contratId, onClose, onChanged }: {
  contratId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [detail, setDetail] = useState<ContratGenereDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [integrity, setIntegrity] = useState<VerifyIntegrityResponse | null>(null);
  const [history, setHistory] = useState<ContratHistoryResponse | null>(null);
  const [sigType, setSigType] = useState<'employe' | 'rh'>('employe');
  const [sigData, setSigData] = useState<string | null>(null);
  const [sigDate, setSigDate] = useState('');
  const [sigPreview, setSigPreview] = useState<{ type: string; b64: string; date: string | null } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try { setDetail(await getContratDetail(contratId)); }
    catch (e: any) { setError(true); toast.error(e?.message ?? tt("Erreur de chargement")); }
    finally { setLoading(false); }
  }, [contratId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e: any) { toast.error(e?.message ?? tt("Erreur")); } finally { setBusy(null); }
  };

  const handleView = () => run('view', async () => {
    const blob = await viewContrat(contratId);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  const handlePdf = () => run('pdf', async () => triggerDownload(await downloadContratPdf(contratId), `contrat_${contratId}.pdf`));
  const handleDocx = () => run('docx', async () => triggerDownload(await downloadContratDocx(contratId), `contrat_${contratId}.docx`));
  const handlePrint = () => run('print', async () => {
    await printContrat(contratId);
    const blob = await viewContrat(contratId);
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank', 'noopener,noreferrer');
    if (w) w.onload = () => { try { w.print(); } catch { /* */ } };
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  const handleIntegrity = () => run('integrity', async () => setIntegrity(await verifyIntegrity(contratId)));
  const handleHistory = () => run('history', async () => setHistory(await getContratHistory(contratId)));
  const handleViewSig = (type: 'employe' | 'rh') => run('view-sig', async () => {
    const s = await getSignature(contratId, type);
    setSigPreview({ type, b64: s.signature_b64, date: s.date });
  });
  const handleSign = () => run('sign', async () => {
    await signerContrat(contratId, {
      type_signature: sigType,
      signature_b64: sigData ?? '',
      date_signature: sigDate || undefined,
    });
    setSigData(null); setSigDate('');
    await load();
    onChanged();
  });

  return (
    <motion.aside
      key="contrat-drawer"
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ type: 'tween', duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
      className="fixed top-0 end-0 z-[100] h-full w-full max-w-xl bg-ink-50 shadow-raise-lg border-s border-ink-200 flex flex-col"
      role="dialog" aria-modal="false" aria-label={tt("Détail du contrat")}
    >
      <div className="flex items-center gap-3 bg-ink-50/95 backdrop-blur border-b border-ink-200 px-5 py-4 shrink-0">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-raise shrink-0"
          style={{ background: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)' }}>
          <FileSignature className="h-5 w-5" />
        </span>
        <h2 className="flex-1 font-display text-xl text-ink-900 leading-tight">{tt("Détail du contrat")}</h2>
        <button onClick={onClose} aria-label={tt("Fermer")}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900 transition-colors">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-6">
        {loading && <div className="flex items-center justify-center py-16 text-ink-400"><Spinner className="h-6 w-6" /></div>}
        {!loading && error && (
          <div className="panel p-6 text-center">
            <p className="text-sm text-ink-600 mb-4">{tt("Impossible de charger le contrat.")}</p>
            <Button variant="outline" onClick={load}><RefreshCw className="h-4 w-4" />{" "}{tt("Réessayer")}</Button>
          </div>
        )}

        {!loading && !error && detail && (
          <>
            {/* Infos */}
            <div className="rounded-xl border border-ink-200 bg-white shadow-flat overflow-hidden">
              <div className="flex items-center gap-2 bg-ink-50 border-b border-ink-150 px-5 py-3">
                <span className="font-semibold text-ink-900 text-sm">{tt("Informations")}</span>
                <StatutTag statut={detail.statut} />
              </div>
              <dl className="p-5 space-y-3">
                <DetailRow label={tt("Type de contrat")}>{detail.type_contrat_code}</DetailRow>
                <DetailRow label={tt("Date de génération")}>{formatDate(detail.date_generation)}</DetailRow>
                <DetailRow label={tt("Signature employé")}>{detail.has_signature_employe ? formatDate(detail.date_signature_employe) : tt("Non signée")}</DetailRow>
                <DetailRow label={tt("Signature RH")}>{detail.has_signature_rh ? formatDate(detail.date_signature_rh) : tt("Non signée")}</DetailRow>
                <DetailRow label={tt("Empreinte (hash)")}>
                  <code className="font-mono text-xs bg-ink-100 text-ink-700 rounded px-1.5 py-0.5">
                    {detail.hash_contenu ? detail.hash_contenu.slice(0, 16) + '…' : '—'}
                  </code>
                </DetailRow>
              </dl>
            </div>

            {/* Actions document */}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={handleView}>
                {busy === 'view' ? <Spinner className="h-4 w-4" /> : <Eye className="h-4 w-4" />}{" "}{tt("Voir")}</Button>
              <Button variant="outline" onClick={handlePdf}>
                {busy === 'pdf' ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}{" "}{tt("PDF")}</Button>
              <Button variant="outline" onClick={handleDocx}>
                {busy === 'docx' ? <Spinner className="h-4 w-4" /> : <FileText className="h-4 w-4" />}{" "}{tt("DOCX")}</Button>
              <Button variant="outline" onClick={handlePrint}>
                {busy === 'print' ? <Spinner className="h-4 w-4" /> : <FileCheck2 className="h-4 w-4" />}{" "}{tt("Imprimer")}</Button>
            </div>

            {/* Intégrité */}
            <div className="rounded-xl border border-ink-200 bg-white shadow-flat p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold text-ink-900 text-sm"><ShieldCheck className="h-4 w-4 text-accent-600" />{" "}{tt("Intégrité")}</span>
                <Button variant="ghost" size="sm" onClick={handleIntegrity}>
                  {busy === 'integrity' ? <Spinner className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}{" "}{tt("Vérifier")}</Button>
              </div>
              {integrity && <p className={`mt-3 text-sm font-medium ${integrity.is_valid ? 'text-emerald-700' : 'text-danger'}`}>{integrity.message}</p>}
            </div>

            {/* Signatures */}
            <div className="rounded-xl border border-ink-200 bg-white shadow-flat p-5 space-y-4">
              <span className="flex items-center gap-2 font-semibold text-ink-900 text-sm"><PenLine className="h-4 w-4 text-accent-600" />{" "}{tt("Signatures")}</span>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={sigType} onChange={(v) => setSigType(v as 'employe' | 'rh')}>
                  <option value="employe">{tt("Employé")}</option>
                  <option value="rh">{tt("RH")}</option>
                </Select>
                <Input type="date" value={sigDate} onChange={(e) => setSigDate(e.target.value)} className="h-9 w-44" />
                <Button variant="ghost" size="sm" onClick={() => handleViewSig('employe')}>
                  <Eye className="h-4 w-4" />{" "}{tt("Sign. employé")}</Button>
                <Button variant="ghost" size="sm" onClick={() => handleViewSig('rh')}>
                  <Eye className="h-4 w-4" />{" "}{tt("Sign. RH")}</Button>
              </div>
              <SignaturePad onChange={setSigData} />
              {sigPreview && (
                <figure className="rounded-lg border border-ink-200 bg-ink-50 p-3">
                  <img src={sigPreview.b64} alt={tt("Signature {{type}}", { type: sigPreview.type })} className="max-h-28 mx-auto" />
                  <figcaption className="text-[11px] text-ink-500 text-center mt-1">{tt("Signature {{type}} · {{formatDate}}", { type: sigPreview.type, formatDate: formatDate(sigPreview.date) })}</figcaption>
                </figure>
              )}
              <div className="flex justify-end">
                <Button variant="accent" onClick={handleSign}>
                  {busy === 'sign' ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}{tt("Enregistrer la signature")}</Button>
              </div>
            </div>

            {/* Historique */}
            <div className="rounded-xl border border-ink-200 bg-white shadow-flat p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold text-ink-900 text-sm"><History className="h-4 w-4 text-accent-600" />{" "}{tt("Historique")}</span>
                <Button variant="ghost" size="sm" onClick={handleHistory}>
                  {busy === 'history' ? <Spinner className="h-4 w-4" /> : <History className="h-4 w-4" />}{" "}{tt("Charger")}</Button>
              </div>
              {history && (
                <ul className="mt-3 space-y-3">
                  {history.timeline.map((ev, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-400" />
                      <div className="flex-1">
                        <p className="text-ink-900 font-medium">{ev.event}</p>
                        <p className="text-[11px] text-ink-500">{formatDate(ev.date)} · {ev.actor}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </motion.aside>
  );
}


/* ════════════════════════════════════════════════════════════════════════
   ONGLET — CONTRATS
   ════════════════════════════════════════════════════════════════════════ */
const PER_PAGE = 20;

function ContratsListTab({ onOpen, openId }: {
  onOpen: (id: string) => void;
  openId: string | null;
}) {
  const [resp, setResp] = useState<ListTousContratsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const [statut, setStatut] = useState('');
  const [dateDepuis, setDateDepuis] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      setResp(await listTousContrats({
        employe_nom: search.trim() || undefined,
        statut: statut || undefined,
        date_depuis: dateDepuis || undefined,
        page, per_page: PER_PAGE,
      }));
    } catch (e: any) { setError(true); toast.error(e?.message ?? tt("Erreur de chargement")); }
    finally { setLoading(false); }
  }, [search, statut, dateDepuis, page, reloadKey]);

  useEffect(() => { load(); }, [load]);

  const contrats = useMemo(() => resp?.contrats ?? [], [resp]);
  const totalPages = resp?.pages ?? 1;

  return (
    <section className="panel overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between gap-3 flex-wrap px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
        <div>
          <div className="label-micro">{tt("Tous les contrats")}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{resp ? tt("{{total}} contrat(s)", { total: resp.total }) : tt("Chargement…")}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <Input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder={tt("Nom employé…")} className="ps-9 h-9 w-48" />
          </div>
          <Select value={statut} onChange={(v) => { setPage(1); setStatut(v); }}>
            <option value="">{tt("Tous statuts")}</option>
            {STATUTS_CONTRAT.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Input type="date" value={dateDepuis} onChange={(e) => { setPage(1); setDateDepuis(e.target.value); }} className="h-9 w-40" />
          <Button variant="ghost" size="sm" onClick={() => setReloadKey((k) => k + 1)}><RefreshCw className="h-3.5 w-3.5" />{" "}{tt("Actualiser")}</Button>
        </div>
      </div>

      <div className="p-4">
        {loading && <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-14 rounded-xl bg-ink-100 animate-pulse" />)}</div>}
        {!loading && error && (
          <div className="panel p-8 text-center">
            <p className="text-sm text-ink-600 mb-4">{tt("Impossible de charger les contrats.")}</p>
            <Button variant="outline" onClick={load}><RefreshCw className="h-4 w-4" />{" "}{tt("Réessayer")}</Button>
          </div>
        )}
        {!loading && !error && contrats.length === 0 && (
          <EmptyBlock icon={FileSignature} title={tt("Aucun contrat")} description={tt("Aucun contrat ne correspond à votre recherche.")} />
        )}
        {!loading && !error && contrats.length > 0 && (
          <div className="space-y-1">
            {contrats.map((c: ContratGenereListItem) => (
              <button key={c.id} onClick={() => onOpen(c.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-start transition-all group animate-fade-in ${openId === c.id ? 'bg-accent-50 border border-accent-200' : 'hover:-translate-y-0.5 hover:shadow-flat border border-transparent'}`}>
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-flat shrink-0" style={{ background: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)' }}>
                  <FileSignature className="w-5 h-5" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink-900 truncate">{c.employe_nom || '—'}</p>
                  <p className="text-[11px] text-ink-500">{c.type_contrat_code} · {formatDate(c.date_generation)}{c.employe_poste ? ` · ${c.employe_poste}` : ''}</p>
                </div>
                <StatutTag statut={c.statut} />
              </button>
            ))}
          </div>
        )}
        {!loading && !error && totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-2 border-t border-ink-150">
            <span className="text-xs text-ink-500">{tt("Page {{page}} / {{totalPages}}", { page: resp?.page, totalPages })}</span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft className="h-4 w-4" />{" "}{tt("Précédent")}</Button>
              <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>{tt("Suivant")}{" "}<ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ONGLET — GÉNÉRER (avec suivi de tâche)
   ════════════════════════════════════════════════════════════════════════ */
function GenererTab({ employes, templates }: { employes: Employe[]; templates: TemplateContratListItem[] }) {
  const [templateId, setTemplateId] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [empSearch, setEmpSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [tracker, setTracker] = useState<TaskTracker>(IDLE_TRACKER);

  const filteredEmp = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return employes;
    return employes.filter((e) => empLabel(e).toLowerCase().includes(q) || (e.poste || '').toLowerCase().includes(q));
  }, [employes, empSearch]);

  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const onProgress = (p: PollProgress) => {
    const { phase, label } = phaseFromState(p.status);
    setTracker({ phase, label, attempt: p.attempt });
  };

  const submit = async () => {
    if (!templateId) { toast.error(tt("Sélectionnez un template.")); return; }
    if (selected.size === 0) { toast.error(tt("Sélectionnez au moins un employé.")); return; }

    setBusy(true);
    setTracker({ phase: 'pending', label: tt("Démarrage…"), attempt: 0 });
    const ids = Array.from(selected);

    try {
      if (ids.length === 1) {
        const r = await genererContrat(ids[0], { template_id: templateId });
        await pollContratTask(r.task_id, { onProgress });
        setTracker({ phase: 'success', label: tt("Terminé"), attempt: 0 });
        toast.success(tt("Contrat généré avec succès."));
      } else {
        // Batch : la tâche racine renvoie la liste des sous-tâches, on suit chacune.
        const r = await batchGenerer({ template_id: templateId, employe_ids: ids });
        const subtasks: Array<{ employe_id: string; task_id: string }> =
          (await pollContratTask(r.task_id, { onProgress })) || [];

        if (Array.isArray(subtasks) && subtasks.length > 0) {
          let done = 0;
          for (const st of subtasks) {
            await pollContratTask(st.task_id, {
              onProgress: (p) => {
                const { phase, label } = phaseFromState(p.status);
                setTracker({ phase: phase === 'success' ? 'started' : phase, label: `${label} (${done}/${subtasks.length})`, attempt: p.attempt });
              },
            });
            done += 1;
          }
        }
        setTracker({ phase: 'success', label: tt("Terminé"), attempt: 0 });
        toast.success(tt("{{length}} contrat(s) générés.", { length: ids.length }));
      }
      setSelected(new Set());
    } catch (e: any) {
      setTracker({ phase: 'error', label: tt("Échec"), attempt: 0, error: e?.message ?? 'Erreur lors de la génération.' });
      toast.error(e?.message ?? tt("Erreur lors de la génération."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel overflow-hidden animate-slide-up">
      <div className="px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
        <div className="label-micro">{tt("Générer un contrat")}</div>
        <div className="font-display text-xl text-ink-900 leading-tight">{tt("Sélectionnez un template et les employés")}</div>
      </div>
      <div className="p-5 space-y-5">
        {/* Template */}
        <Field label={tt("Template")}>
          <Select value={templateId} onChange={setTemplateId} className="w-full sm:w-96">
            <option value="">{tt("— Choisir un template —")}</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{tt("{{nom}} · {{type_contrat_code}} (v{{version}}) · {{statut}}", { nom: t.nom, type_contrat_code: t.type_contrat_code, version: t.version, statut: t.statut })}</option>)}
          </Select>
        </Field>

        {/* Employés */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label-micro">{tt("Employés ({{size}} sélectionné(s))", { size: selected.size })}</label>
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <Input value={empSearch} onChange={(e) => setEmpSearch(e.target.value)} placeholder={tt("Filtrer…")} className="ps-9 h-9 w-48" />
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto rounded-xl border border-ink-200 divide-y divide-ink-100">
            {filteredEmp.length === 0 ? (
              <p className="text-sm text-ink-500 p-4 text-center">{tt("Aucun employé.")}</p>
            ) : filteredEmp.map((e) => (
              <label key={e.id} className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-ink-50 transition-colors">
                <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggle(e.id)} className="accent-accent-500 h-4 w-4" />
                <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white shrink-0" style={{ background: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)' }}><Users className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink-900 truncate">{empLabel(e)}</span>
                  {e.poste && <span className="block text-[11px] text-ink-500">{e.poste}</span>}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Suivi de progression */}
        <TaskProgress tracker={tracker} title={selected.size > 1 ? tt("Génération en lot") : tt("Génération du contrat")} />

        <div className="flex justify-end">
          <Button variant="accent" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {selected.size > 1 ? tt("Générer {{size}} contrats", { size: selected.size }) : tt("Générer le contrat")}
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ONGLET — TEMPLATES (avec suivi du scan)
   ════════════════════════════════════════════════════════════════════════ */
function TemplatesTab({ templates, loading, error, reload, onOpen, openId, types }: {
  templates: TemplateContratListItem[];
  loading: boolean;
  error: boolean;
  reload: () => void;
  onOpen: (id: string) => void;
  openId: string | null;
  types: TypeContratOut[];
}) {
  const [filterStatut, setFilterStatut] = useState('');
  const [scanType, setScanType] = useState('');
  const [scanNom, setScanNom] = useState('');
  const [scanFile, setScanFile] = useState<File | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanTracker, setScanTracker] = useState<TaskTracker>(IDLE_TRACKER);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const shown = useMemo(() => filterStatut ? templates.filter((t) => t.statut === filterStatut) : templates, [templates, filterStatut]);

  const onScanProgress = (p: PollProgress) => {
    const { phase, label } = phaseFromState(p.status);
    setScanTracker({ phase, label, attempt: p.attempt });
  };

  const submitScan = async () => {
    if (!scanType) { toast.error(tt("Sélectionnez un type de contrat.")); return; }
    if (!scanNom.trim()) { toast.error(tt("Renseignez le nom du template.")); return; }
    if (!scanFile) { toast.error(tt("Sélectionnez un fichier.")); return; }

    setScanBusy(true);
    setScanTracker({ phase: 'pending', label: tt("Démarrage…"), attempt: 0 });
    try {
      const r = await scanTemplate(scanType.trim(), scanNom.trim(), scanFile);
      await pollContratTask(r.task_id, { onProgress: onScanProgress, timeoutMs: 120000 });
      setScanTracker({ phase: 'success', label: tt("Terminé"), attempt: 0 });
      toast.success(tt("Template scanné avec succès."));
      setScanType(''); setScanNom(''); setScanFile(null);
      reload();
    } catch (e: any) {
      setScanTracker({ phase: 'error', label: tt("Échec"), attempt: 0, error: e?.message ?? 'Erreur lors du scan.' });
      toast.error(e?.message ?? tt("Erreur lors du scan."));
    } finally {
      setScanBusy(false);
    }
  };

  const doValidate = async (id: string) => {
    setActionBusy(id);
    try { await validateTemplate(id); toast.success(tt("Template validé.")); reload(); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setActionBusy(null); }
  };

  const doDelete = async (id: string) => {
    setActionBusy(id);
    try { await deleteTemplate(id); toast.success(tt("Template archivé.")); reload(); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setActionBusy(null); }
  };

  return (
    <div className="space-y-6">
      {/* Scan */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div className="label-micro">{tt("Scanner un template")}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{tt("Importez l'image (PNG, JPG, PDF) d'un contrat")}</div>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={tt("Type de contrat")}>
              <Select value={scanType} onChange={setScanType} className="w-full">
                <option value="">{tt("— Choisir un type —")}</option>
                {types.filter((t) => t.actif).map((t) => (
                  <option key={t.code} value={t.code}>{t.libelle} · {t.code}</option>
                ))}
              </Select>
            </Field>
            <Field label={tt("Nom du template")}>
              <Input value={scanNom} onChange={(e) => setScanNom(e.target.value)} placeholder={tt("Ex : Contrat CDI v2")} className="h-9 w-full" />
            </Field>
          </div>
          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-300 bg-ink-50 px-4 py-8 cursor-pointer hover:border-accent-300 transition-colors">
            <UploadCloud className="h-7 w-7 text-ink-400" />
            <span className="text-sm text-ink-600">{scanFile ? scanFile.name : tt("Cliquez pour choisir un fichier (PNG, JPG, PDF)")}</span>
            <input type="file" accept=".png,.jpg,.webp,.pdf" className="hidden" onChange={(e) => setScanFile(e.target.files?.[0] || null)} />
          </label>

          {/* Suivi du scan */}
          <TaskProgress tracker={scanTracker} title={tt("Scan du template")} />

          <div className="flex justify-end">
            <Button variant="accent" onClick={submitScan} disabled={scanBusy}>
              {scanBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}{" "}{tt("Lancer le scan")}</Button>
          </div>
        </div>
      </section>

      {/* Liste templates */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between gap-3 flex-wrap px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div>
            <div className="label-micro">{tt("Templates")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("{{length}} template(s)", { length: templates.length })}</div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={filterStatut} onChange={setFilterStatut}>
              <option value="">{tt("Tous statuts")}</option>
              {STATUTS_TEMPLATE.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Button variant="ghost" size="sm" onClick={reload}><RefreshCw className="h-3.5 w-3.5" />{" "}{tt("Actualiser")}</Button>
          </div>
        </div>
        <div className="p-4">
          {loading && <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 rounded-xl bg-ink-100 animate-pulse" />)}</div>}
          {!loading && error && (
            <div className="panel p-8 text-center">
              <p className="text-sm text-ink-600 mb-4">{tt("Impossible de charger les templates.")}</p>
              <Button variant="outline" onClick={reload}><RefreshCw className="h-4 w-4" />{" "}{tt("Réessayer")}</Button>
            </div>
          )}
          {!loading && !error && shown.length === 0 && <EmptyBlock icon={ScanLine} title={tt("Aucun template")} description={tt("Scannez un contrat pour créer votre premier template.")} />}
          {!loading && !error && shown.length > 0 && (
            <div className="space-y-1">
              {shown.map((t) => (
                <div key={t.id} className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all group animate-fade-in ${openId === t.id ? 'bg-accent-50 border border-accent-200' : 'hover:-translate-y-0.5 hover:shadow-flat border border-transparent'}`}>
                  <button onClick={() => onOpen(t.id)} className="flex items-center gap-3 min-w-0 flex-1 text-start">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-flat shrink-0" style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}>
                      <ScanLine className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink-900 truncate">{t.nom || '—'}</p>
                      <p className="text-[11px] text-ink-500">{tt("{{type_contrat_code}} · v{{version}} ·", { type_contrat_code: t.type_contrat_code, version: t.version })}{" "}{Math.round((t.confiance_scan || 0) * 100)}% · {formatDate(t.created_at)}</p>
                    </div>
                  </button>
                  <StatutTag statut={t.statut} />
                  <Button variant="ghost" size="sm" onClick={() => doValidate(t.id)}>
                    {actionBusy === t.id ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}{" "}{tt("Valider")}</Button>
                  <button onClick={() => doDelete(t.id)}
                    className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50 transition-all" aria-label={tt("Archiver")}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   ONGLET — TYPES DE CONTRAT (Configuration)
   ════════════════════════════════════════════════════════════════════════ */
function TypesTab({ types, loading, error, reload, templates }: {
  types: TypeContratOut[];
  loading: boolean;
  error: boolean;
  reload: () => void;
  templates: TemplateContratListItem[];
}) {
  const [code, setCode] = useState('');
  const [libelle, setLibelle] = useState('');
  const [description, setDescription] = useState('');
  const [templateDefautId, setTemplateDefautId] = useState('');
  const [templatePersoId, setTemplatePersoId] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  const [editCode, setEditCode] = useState<string | null>(null);
  const [editLibelle, setEditLibelle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTemplateDefautId, setEditTemplateDefautId] = useState('');
  const [editTemplatePersoId, setEditTemplatePersoId] = useState('');
  const [editActif, setEditActif] = useState(true);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const tplLabel = (id?: string | null) => {
    if (!id) return null;
    const t = templates.find((x) => x.id === id);
    return t ? `${t.nom} · ${t.type_contrat_code} (v${t.version})` : id;
  };

  const submitCreate = async () => {
    if (!code.trim()) { toast.error(tt("Le code est requis.")); return; }
    if (!libelle.trim()) { toast.error(tt("Le libellé est requis.")); return; }
    setCreateBusy(true);
    try {
      await createTypeContrat({
        code: code.trim().toUpperCase(),
        libelle: libelle.trim(),
        description: description.trim() || undefined,
        template_defaut_id: templateDefautId || null,
        template_personnalise_id: templatePersoId || null,
      });
      toast.success(tt("Type de contrat créé."));
      setCode(''); setLibelle(''); setDescription(''); setTemplateDefautId(''); setTemplatePersoId('');
      reload();
    } catch (e: any) { toast.error(e?.message ?? tt("Erreur lors de la création.")); }
    finally { setCreateBusy(false); }
  };

  const startEdit = (t: TypeContratOut) => {
    setEditCode(t.code);
    setEditLibelle(t.libelle);
    setEditDescription(t.description || '');
    setEditActif(t.actif);
    setEditTemplateDefautId('');
    setEditTemplatePersoId('');
  };

  const cancelEdit = () => setEditCode(null);

  const submitEdit = async (codeKey: string) => {
    setActionBusy(codeKey);
    try {
      await updateTypeContrat(codeKey, {
        libelle: editLibelle.trim() || undefined,
        description: editDescription.trim(),
        actif: editActif,
        ...(editTemplateDefautId ? { template_defaut_id: editTemplateDefautId } : {}),
        ...(editTemplatePersoId ? { template_personnalise_id: editTemplatePersoId } : {}),
      });
      toast.success(tt("Type de contrat mis à jour."));
      setEditCode(null);
      reload();
    } catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setActionBusy(null); }
  };

  const doDelete = async (codeKey: string) => {
    setActionBusy(codeKey);
    try { await deleteTypeContrat(codeKey); toast.success(tt("Type « {{codeKey}} » désactivé.", { codeKey })); reload(); }
    catch (e: any) { toast.error(e?.message ?? tt("Erreur")); }
    finally { setActionBusy(null); }
  };

  return (
    <div className="space-y-6">
      {/* Création */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div className="label-micro">{tt("Nouveau type de contrat")}</div>
          <div className="font-display text-xl text-ink-900 leading-tight">{tt("Configurez un type de contrat")}</div>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={tt("Code (lettres majuscules, chiffres, _)")}>
              <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={tt("Ex : CDI")} maxLength={20} className="h-9 w-full" />
            </Field>
            <Field label={tt("Libellé")}>
              <Input value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder={tt("Ex : Contrat à durée indéterminée")} className="h-9 w-full" />
            </Field>
          </div>
          <Field label={tt("Description (optionnel)")}>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={tt("Description du type de contrat")} className="h-9 w-full" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={tt("Template par défaut (optionnel)")}>
              <Select value={templateDefautId} onChange={setTemplateDefautId} className="w-full">
                <option value="">{tt("— Aucun —")}</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{tt("{{nom}} · {{type_contrat_code}} (v{{version}})", { nom: t.nom, type_contrat_code: t.type_contrat_code, version: t.version })}</option>)}
              </Select>
            </Field>
            <Field label={tt("Template personnalisé (optionnel)")}>
              <Select value={templatePersoId} onChange={setTemplatePersoId} className="w-full">
                <option value="">{tt("— Aucun —")}</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{tt("{{nom}} · {{type_contrat_code}} (v{{version}})", { nom: t.nom, type_contrat_code: t.type_contrat_code, version: t.version })}</option>)}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end">
            <Button variant="accent" onClick={submitCreate} disabled={createBusy}>
              {createBusy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{" "}{tt("Créer le type")}</Button>
          </div>
        </div>
      </section>

      {/* Liste des types */}
      <section className="panel overflow-hidden animate-slide-up">
        <div className="flex items-center justify-between gap-3 flex-wrap px-5 py-4 border-b border-ink-200 bg-gradient-to-b from-ink-50/40 to-transparent">
          <div>
            <div className="label-micro">{tt("Types configurés")}</div>
            <div className="font-display text-xl text-ink-900 leading-tight">{tt("{{length}} type(s)", { length: types.length })}</div>
          </div>
          <Button variant="ghost" size="sm" onClick={reload}><RefreshCw className="h-3.5 w-3.5" />{" "}{tt("Actualiser")}</Button>
        </div>
        <div className="p-4">
          {loading && <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 rounded-xl bg-ink-100 animate-pulse" />)}</div>}
          {!loading && error && (
            <div className="panel p-8 text-center">
              <p className="text-sm text-ink-600 mb-4">{tt("Impossible de charger les types de contrat.")}</p>
              <Button variant="outline" onClick={reload}><RefreshCw className="h-4 w-4" />{" "}{tt("Réessayer")}</Button>
            </div>
          )}
          {!loading && !error && types.length === 0 && <EmptyBlock icon={Layers} title={tt("Aucun type")} description={tt("Créez votre premier type de contrat ci-dessus.")} />}
          {!loading && !error && types.length > 0 && (
            <div className="space-y-1">
              {types.map((t) => (
                <div key={t.id} className="rounded-xl border border-transparent hover:shadow-flat transition-all animate-fade-in">
                  {editCode === t.code ? (
                    <div className="p-4 space-y-3 bg-accent-50 rounded-xl border border-accent-200">
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-xs bg-ink-100 text-ink-700 rounded px-1.5 py-0.5">{t.code}</code>
                        <span className="text-[11px] text-ink-500">{tt("Le code n'est pas modifiable")}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field label={tt("Libellé")}>
                          <Input value={editLibelle} onChange={(e) => setEditLibelle(e.target.value)} className="h-9 w-full" />
                        </Field>
                        <Field label={tt("Description")}>
                          <Input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="h-9 w-full" />
                        </Field>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <Field label={tt("Template par défaut")}>
                          <Select value={editTemplateDefautId} onChange={setEditTemplateDefautId} className="w-full">
                            <option value="">{tt("— Inchangé —")}</option>
                            {templates.map((x) => <option key={x.id} value={x.id}>{tt("{{nom}} · {{type_contrat_code}} (v{{version}})", { nom: x.nom, type_contrat_code: x.type_contrat_code, version: x.version })}</option>)}
                          </Select>
                        </Field>
                        <Field label={tt("Template personnalisé")}>
                          <Select value={editTemplatePersoId} onChange={setEditTemplatePersoId} className="w-full">
                            <option value="">{tt("— Inchangé —")}</option>
                            {templates.map((x) => <option key={x.id} value={x.id}>{tt("{{nom}} · {{type_contrat_code}} (v{{version}})", { nom: x.nom, type_contrat_code: x.type_contrat_code, version: x.version })}</option>)}
                          </Select>
                        </Field>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-ink-700">
                        <input type="checkbox" checked={editActif} onChange={(e) => setEditActif(e.target.checked)} className="accent-accent-500 h-4 w-4" />{tt("Actif")}</label>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={cancelEdit}><X className="h-4 w-4" />{" "}{tt("Annuler")}</Button>
                        <Button variant="accent" size="sm" onClick={() => submitEdit(t.code)}>
                          {actionBusy === t.code ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}{" "}{tt("Enregistrer")}</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 px-3 py-3">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-flat shrink-0" style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}>
                        <Settings2 className="w-5 h-5" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-ink-900 truncate">{t.libelle}</p>
                          <code className="font-mono text-xs bg-ink-100 text-ink-700 rounded px-1.5 py-0.5">{t.code}</code>
                        </div>
                        <p className="text-[11px] text-ink-500 truncate">{t.description || tt("Aucune description")}</p>
                      </div>
                      <StatutTag statut={t.actif ? 'actif' : 'archive'} />
                      <Button variant="ghost" size="sm" onClick={() => startEdit(t)}>
                        <Pencil className="h-4 w-4" />{" "}{tt("Modifier")}</Button>
                      <button onClick={() => doDelete(t.code)}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50 transition-all" aria-label={tt("Désactiver")}>
                        {actionBusy === t.code ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   CONTENU PRINCIPAL
   ════════════════════════════════════════════════════════════════════════ */
const TABS: { key: Tab; label: string; icon: any; gradient: string }[] = [
  { key: 'contrats', label: tt("Contrats"), icon: FileSignature, gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)' },
  { key: 'generer', label: tt("Générer"), icon: Wand2, gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)' },
  { key: 'templates', label: tt("Templates"), icon: ScanLine, gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' },
  { key: 'types', label: tt("Types de contrat"), icon: Settings2, gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' },
];

export default function ContratsContent() {
  const [tab, setTab] = useState<Tab>('contrats');
  const [employes, setEmployes] = useState<Employe[]>([]);
  const [empLoading, setEmpLoading] = useState(true);
  const [templates, setTemplates] = useState<TemplateContratListItem[]>([]);
  const [tplLoading, setTplLoading] = useState(true);
  const [tplError, setTplError] = useState(false);
  const [types, setTypes] = useState<TypeContratOut[]>([]);
  const [typesLoading, setTypesLoading] = useState(true);
  const [typesError, setTypesError] = useState(false);
  const [openContratId, setOpenContratId] = useState<string | null>(null);
  const [openTemplateId, setOpenTemplateId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getEmployes()
      .then((data) => { if (alive) setEmployes(Array.isArray(data) ? data : (data?.employes ?? [])); })
      .catch((e: any) => { if (alive) { setEmployes([]); toast.error(e?.message ?? tt("Erreur de chargement")); } })
      .finally(() => { if (alive) setEmpLoading(false); });
    return () => { alive = false; };
  }, []);

  const loadTemplates = useCallback(async () => {
    setTplLoading(true); setTplError(false);
    try {
      const r = await listTemplates();
      setTemplates(r?.templates ?? []);
    } catch (e: any) { setTplError(true); toast.error(e?.message ?? tt("Erreur de chargement")); }
    finally { setTplLoading(false); }
  }, []);

  const loadTypes = useCallback(async () => {
    setTypesLoading(true); setTypesError(false);
    try {
      const r = await listTypeContrats();
      setTypes(Array.isArray(r) ? r : []);
    } catch (e: any) { setTypesError(true); toast.error(e?.message ?? tt("Erreur de chargement")); }
    finally { setTypesLoading(false); }
  }, []);

  useEffect(() => { loadTemplates(); }, [loadTemplates]);
  useEffect(() => { loadTypes(); }, [loadTypes]);

  if (empLoading) return <LoadingBlock label={tt("Chargement des contrats…")} />;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HEADER ═══════ */}
      <header
        className="relative panel overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
        <div className="relative px-6 lg:px-8 py-6">
          <div className="label-micro mb-3 flex items-center gap-2">
            <FileSignature className="h-3 w-3 text-accent-600" />{tt("Gestion des contrats")}</div>
          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Contrats")}{" "}<em className="not-italic relative inline-block">
              <span className="relative z-10 text-gradient-y">{tt("& signatures")}</span>
              <span
                className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
              />
            </em>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Templates, génération et signatures électroniques.")}</p>

          {/* Onglets */}
          <nav className="mt-6 flex flex-wrap items-center gap-2" role="tablist" aria-label={tt("Sections contrats")}>
            {TABS.map(({ key, label, icon: Icon, gradient }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(key)}
                  className="relative inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-all"
                  style={{
                    background: active ? gradient : '#FFFFFF',
                    border: active ? '2px solid transparent' : '2px solid #D9D6C6',
                    color: active ? '#FFFFFF' : '#494638',
                    boxShadow: active ? '0 8px 20px -6px rgba(15,14,10,0.25)' : '0 1px 0 0 rgb(15 14 10 / 0.04)',
                  }}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.4} />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ═══════ CONTENU ═══════ */}
      {tab === 'contrats' && (
        <ContratsListTab onOpen={setOpenContratId} openId={openContratId} />
      )}

      {tab === 'generer' && (
        <GenererTab employes={employes} templates={templates} />
      )}

      {tab === 'templates' && (
        <TemplatesTab
          templates={templates}
          loading={tplLoading}
          error={tplError}
          reload={loadTemplates}
          onOpen={setOpenTemplateId}
          openId={openTemplateId}
          types={types}
        />
      )}

      {tab === 'types' && (
        <TypesTab
          types={types}
          loading={typesLoading}
          error={typesError}
          reload={loadTypes}
          templates={templates}
        />
      )}

      {/* ═══════ DRAWERS ═══════ */}
      <AnimatePresence>
        {openContratId && (
          <>
            <motion.div
              key="contrat-overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[90] bg-ink-900/30 backdrop-blur-[1px]"
              onClick={() => setOpenContratId(null)}
            />
            <ContratDrawer
              key="contrat-drawer-wrap"
              contratId={openContratId}
              onClose={() => setOpenContratId(null)}
              onChanged={() => { /* rechargement géré par le drawer */ }}
            />
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {openTemplateId && (
          <>
            <motion.div
              key="template-overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[90] bg-ink-900/30 backdrop-blur-[1px]"
              onClick={() => setOpenTemplateId(null)}
            />
            <TemplateDetailContrat templateId={openTemplateId} onClose={() => setOpenTemplateId(null)} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}