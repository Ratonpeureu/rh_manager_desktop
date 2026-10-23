import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, ReceiptText, FileText, FilePlus2, Plus, Trash2, Eye, EyeOff,
  Pencil, CheckCircle2, Wallet, Ban, RotateCcw, Download, FileSpreadsheet,
  X, Loader2, RefreshCw, ListChecks, UserPlus,
  ScanLine, Upload, Image as ImageIcon, Camera, AlertTriangle, Sparkles, CheckCircle,
  Clock, AlertCircle, CalendarClock,Settings2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  useReactTable, getCoreRowModel, flexRender, createColumnHelper,
} from '@tanstack/react-table';
import toast from 'react-hot-toast';
import {
  facturationTiersList,
  facturationTiersCreate,
  facturationFacturesList,
  facturationFactureGet,
  facturationFactureCreate,
  facturationFactureUpdate,
  facturationFactureDelete,
  facturationFactureValider,
  facturationFacturePayer,
  facturationFactureAnnuler,
  facturationFactureAvoir,
  facturationFacturePdf,
  facturationExportJournalVentes,
  facturationJournalVentesPreview,
  facturationScan,
  facturationScanConfirmer,
  facturationSecteurs,
  facturationUploadPhotoTiers,
  facturationDeletePhotoTiers,
  Tiers,
  TiersCreateBody,
  Facture,
  FactureBody,
  LigneBody,
  PaiementBody,
  AvoirBody,
  ConfirmerScanBody,
  LigneScanBody,
  StatutFacture,
  TypeDocumentFacture,
  ModePaiement,
  JournalVentesPreview,
  JournalVentesLigne,
} from '@/lib/api_routes/facturation_api';
import { Button } from '@/components/ui/Button';
import { LoadingBlock, Spinner } from '@/components/ui/Loading';
import { LayoutDashboard, ReceiptText as ReceiptTextTab } from 'lucide-react';
import { DashboardSection } from '@/components/Facturation/DashboardSection';
import { FacturationParametresSection } from '@/components/Facturation/FacturationParametresSection';

/* ════════════════════════════════════════════════════════════════════════
   CLASSES CHAMPS
   ════════════════════════════════════════════════════════════════════════ */
const inputCls =
  'w-full h-9 rounded-md border border-ink-200 bg-white px-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400';
const selectCls =
  'w-full h-9 rounded-md border border-ink-200 bg-white px-2.5 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400';

/* ════════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════════ */
function currentPeriode(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function formatFcfa(n: number | undefined | null): string {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('fr-FR').format(Math.round(Number(n))) + ' F';
}
function formatDateLong(d: Date) {
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}
function blobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = window.document.createElement('a');
  a.href = url;
  a.download = filename;
  window.document.body.appendChild(a);
  a.click();
  window.document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Photo par défaut selon le type de tiers. */
function tiersDefaultPhoto(typeTiers?: string | null): string {
  const base = '?auto=format&fit=crop&w=128&h=128&q=60';
  const t = (typeTiers || '').toLowerCase();
  if (t === 'fournisseur') return `https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d${base}`;
  if (t === 'client') return `https://images.unsplash.com/photo-1560250097-0b93528c311a${base}`;
  return `https://images.unsplash.com/photo-1521737604893-d14cc237f11d${base}`;
}
function tiersPhotoSrc(t?: Tiers | null): string {
  const anyT = t as any;
  const raw = anyT?.avatar_b64 ?? anyT?.photo_b64 ?? anyT?.photo_url ?? anyT?.avatar_url ?? null;
  if (raw && typeof raw === 'string' && raw.length > 0) {
    if (raw.startsWith('http') || raw.startsWith('data:')) return raw;
    return `data:image/*;base64,${raw}`;
  }
  return tiersDefaultPhoto(t?.type_tiers);
}

/* Mise en évidence de l'échéance — AFFICHAGE UNIQUEMENT (aucune logique métier).
   Toutes les valeurs viennent du backend (statut_echeance, jours_restants_echeance). */
type EcheanceTone = 'overdue' | 'soon' | 'normal' | 'none';
function echeanceInfo(f: Facture): { tone: EcheanceTone; days: number | null; label: string } {
  if (!f.date_echeance) return { tone: 'none', days: null, label: '—' };
  const days = f.jours_restants_echeance ?? null;
  if (f.statut_echeance === 'en_retard') return { tone: 'overdue', days, label: f.date_echeance };
  if (f.statut_echeance === 'echeance_proche') return { tone: 'soon', days, label: f.date_echeance };
  return { tone: 'normal', days, label: f.date_echeance };
}

/* Flag « payée en retard » — lit STRICTEMENT le champ backend paye_en_retard.
   Aucun calcul front : on n'évalue jamais date_paiement vs date_echeance ici. */
function payeEnRetard(f: Facture): boolean {
  return (f as any).paye_en_retard === true;
}

const MODES_PAIEMENT: { value: ModePaiement; label: string }[] = [
  { value: 'virement', label: 'Virement' },
  { value: 'especes', label: 'Espèces' },
  { value: 'cheque', label: 'Chèque' },
  { value: 'mobile_money', label: 'Mobile Money' },
];

const emptyLigne = (): LigneBody => ({
  description: '', quantite: 1, prix_unitaire_ht: 0, taux_tva: 18, compte_comptable: '706000',
});
const emptyLigneScan = (): LigneScanBody => ({
  description: '', quantite: 1, prix_unitaire_ht: 0, taux_tva: 18, compte_comptable: '706000',
});

function secteurOption(item: any): { value: string; label: string } {
  if (typeof item === 'string') return { value: item, label: item };
  const value = String(item?.code ?? item?.id ?? item?.value ?? item?.nom ?? '');
  const label = String(item?.nom ?? item?.libelle ?? item?.label ?? item?.code ?? value);
  return { value, label };
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE
   ════════════════════════════════════════════════════════════════════════ */
export default function FacturationPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tiers, setTiers] = useState<Tiers[]>([]);
  const [factures, setFactures] = useState<Facture[]>([]);
  const [fStatut, setFStatut] = useState<StatutFacture | ''>('');
  const [fTiers, setFTiers] = useState<string>('');
  const [fType, setFType] = useState<TypeDocumentFacture | ''>('');
  const [fPeriode, setFPeriode] = useState<string>('');
  const [factureModal, setFactureModal] = useState<{ mode: 'create' | 'edit'; facture?: Facture } | null>(null);
  const [viewModal, setViewModal] = useState<Facture | null>(null);
  const [paiementModal, setPaiementModal] = useState<Facture | null>(null);
  const [avoirModal, setAvoirModal] = useState<Facture | null>(null);
  const [scanModal, setScanModal] = useState<boolean>(false);
  const periode = currentPeriode();
  const now = new Date();
  const [tab, setTab] = useState<'dashboard' | 'factures' | 'parametres'>('factures');

  const tiersMap = useMemo(() => {
    const m = new Map<string, Tiers>();
    tiers.forEach((t) => m.set(t.id, t));
    return m;
  }, [tiers]);

  const loadFactures = useCallback(async () => {
    const list = await facturationFacturesList({
      statut: fStatut || undefined,
      tiers_id: fTiers || undefined,
      type_document: fType || undefined,
      periode: fPeriode || undefined,
    });
    setFactures(Array.isArray(list) ? list : []);
  }, [fStatut, fTiers, fType, fPeriode]);

  const refreshAll = useCallback(async () => {
    const [ts, fs] = await Promise.allSettled([
      facturationTiersList(),
      facturationFacturesList({
        statut: fStatut || undefined,
        tiers_id: fTiers || undefined,
        type_document: fType || undefined,
        periode: fPeriode || undefined,
      }),
    ]);
    setTiers(ts.status === 'fulfilled' && Array.isArray(ts.value) ? ts.value : []);
    setFactures(fs.status === 'fulfilled' && Array.isArray(fs.value) ? fs.value : []);
  }, [fStatut, fTiers, fType, fPeriode]);

  useEffect(() => {
    (async () => {
      try { await refreshAll(); } finally { setLoading(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading) return;
    loadFactures().catch(() => setFactures([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fStatut, fTiers, fType, fPeriode]);

  const handleTiersCreated = (t: Tiers) => {
    setTiers((prev) => {
      const exists = prev.some((x) => x.id === t.id);
      return exists ? prev.map((x) => (x.id === t.id ? t : x)) : [...prev, t];
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try { await refreshAll(); } finally { setRefreshing(false); }
  };

  /* ── Actions workflow ──────────────────────────────────────────── */
  const handleValider = async (f: Facture) => {
    if (!confirm('Valider définitivement cette facture ? Elle ne sera plus modifiable.')) return;
    try {
      await facturationFactureValider(f.id);
      toast.success('Facture validée');
      await loadFactures();
    } catch (e: any) { toast.error(e?.message ?? 'Erreur validation'); }
  };

  const handleAnnuler = async (f: Facture) => {
    if (!confirm('Annuler ce brouillon ?')) return;
    try {
      await facturationFactureAnnuler(f.id);
      toast.success('Brouillon annulé');
      await loadFactures();
    } catch (e: any) { toast.error(e?.message ?? 'Erreur annulation'); }
  };

  const handleDelete = async (f: Facture) => {
    if (!confirm('Supprimer ce brouillon ?')) return;
    try {
      await facturationFactureDelete(f.id);
      toast.success('Brouillon supprimé');
      await loadFactures();
    } catch (e: any) { toast.error(e?.message ?? 'Erreur suppression'); }
  };

  const handlePdf = async (f: Facture) => {
    try {
      const { blob, filename } = await facturationFacturePdf(f.id);
      blobDownload(blob, filename);
    } catch (e: any) { toast.error(e?.message ?? 'Erreur génération PDF'); }
  };

  if (loading) return <LoadingBlock label="Chargement de la facturation…" />;

  const nbBrouillon = factures.filter((f) => f.statut === 'brouillon').length;
  const nbValidee = factures.filter((f) => f.statut === 'validee').length;
  const nbPayee = factures.filter((f) => f.statut === 'payee').length;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn active={tab === 'dashboard'} onClick={() => setTab('dashboard')} icon={LayoutDashboard} label="Tableau de bord" />
        <TabBtn active={tab === 'factures'} onClick={() => setTab('factures')} icon={ReceiptTextTab} label="Factures & journal" />
        <TabBtn active={tab === 'parametres'} onClick={() => setTab('parametres')} icon={Settings2} label="Paramètres" />

      </div>

      {tab === 'dashboard' && <DashboardSection />}
      {tab === 'parametres' && <FacturationParametresSection />}

      

      {tab === 'factures' && (
        <>
          {/* ═══════ HEADER ═══════ */}
          <header
            className="relative panel overflow-hidden animate-slide-up"
            style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)' }}
          >
            <div
              className="absolute inset-0 pointer-events-none opacity-50"
              style={{ backgroundImage: 'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)', backgroundSize: '14px 14px' }}
            />
            <div
              className="absolute -top-24 -right-24 h-72 w-72 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.45) 0%, transparent 70%)' }}
            />
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
            <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6">
              <div>
                <div className="label-micro mb-3 flex items-center gap-2">
                  <ReceiptText className="h-3 w-3 text-accent-600" />
                  Module Facturation
                </div>
                <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
                  Gestion des{' '}
                  <em className="not-italic relative inline-block">
                    <span className="relative z-10 text-gradient-y">factures</span>
                    <span
                      className="absolute left-0 right-0 bottom-1 h-3 -z-0 rounded-sm"
                      style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                    />
                  </em>
                </h1>
                <p className="mt-2 max-w-xl text-sm text-ink-600">
                  Brouillons, validation, paiement, avoirs et journal des ventes.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 rounded-md border border-ink-200 bg-white px-5 py-3 shadow-raise">
                <div className="label-micro">{formatDateLong(now)}</div>
                <div className="font-display text-3xl leading-none text-ink-900">{periode}</div>
              </div>
            </div>
          </header>

          {/* ═══════ COMPTEURS ═══════ */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <CounterCard label="Factures listées" value={factures.length} icon={ReceiptText} tone="neutral" />
            <CounterCard label="Brouillons" value={nbBrouillon} icon={FileText} tone="draft" />
            <CounterCard label="Validées" value={nbValidee} icon={CheckCircle2} tone="valid" />
            <CounterCard label="Payées" value={nbPayee} icon={Wallet} tone="paid" />
          </section>

          {/* ═══════ JOURNAL DES VENTES ═══════ */}
          <JournalVentesPanel defaultPeriode={periode} />

          {/* ═══════ FILTRES + ACTION ═══════ */}
          <section className="panel p-4 animate-slide-up">
            <div className="flex items-end gap-3 flex-wrap">
              <FieldBox label="Statut">
                <select value={fStatut} onChange={(e) => setFStatut(e.target.value as StatutFacture | '')} className={selectCls}>
                  <option value="">Tous</option>
                  <option value="brouillon">Brouillon</option>
                  <option value="validee">Validée</option>
                  <option value="payee">Payée</option>
                  <option value="annulee">Annulée</option>
                </select>
              </FieldBox>
              <FieldBox label="Tiers">
                <select value={fTiers} onChange={(e) => setFTiers(e.target.value)} className={selectCls}>
                  <option value="">Tous</option>
                  {tiers.map((t) => (
                    <option key={t.id} value={t.id}>{t.nom || t.raison_sociale || t.id}</option>
                  ))}
                </select>
              </FieldBox>
              <FieldBox label="Type">
                <select value={fType} onChange={(e) => setFType(e.target.value as TypeDocumentFacture | '')} className={selectCls}>
                  <option value="">Tous</option>
                  <option value="FAC">Facture</option>
                  <option value="AVO">Avoir</option>
                </select>
              </FieldBox>
              <FieldBox label="Période (YYYY-MM)">
                <input type="month" value={fPeriode} onChange={(e) => setFPeriode(e.target.value)} className={inputCls} />
              </FieldBox>
              <div className="ml-auto flex items-center gap-2">
                <Button onClick={handleRefresh} disabled={refreshing} className="btn-outline">
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  Rafraîchir
                </Button>
                <Button onClick={() => setScanModal(true)} className="btn-outline">
                  <ScanLine className="h-4 w-4" />
                  Scanner une facture
                </Button>
                <Button onClick={() => setFactureModal({ mode: 'create' })} className="btn-accent">
                  <Plus className="h-4 w-4" strokeWidth={2.6} />
                  Nouvelle facture
                </Button>
              </div>
            </div>
          </section>

          {/* ═══════ TABLE FACTURES ═══════ */}
          <section className="animate-slide-up">
            {factures.length === 0 ? (
              <div className="panel flex flex-col items-center justify-center gap-3 py-16 text-ink-500">
                <FilePlus2 className="h-10 w-10 text-ink-300" />
                <p className="text-sm">Aucune facture pour ces critères.</p>
                <Button onClick={() => setFactureModal({ mode: 'create' })} className="btn-accent">
                  <Plus className="h-4 w-4" /> Créer une facture
                </Button>
              </div>
            ) : (
              <FacturesTable
                factures={factures}
                tiersMap={tiersMap}
                onView={(f) => setViewModal(f)}
                onPdf={handlePdf}
                onEdit={(f) => setFactureModal({ mode: 'edit', facture: f })}
                onValider={handleValider}
                onAnnuler={handleAnnuler}
                onDelete={handleDelete}
                onPaiement={(f) => setPaiementModal(f)}
                onAvoir={(f) => setAvoirModal(f)}
              />
            )}
          </section>

          {/* ═══════ MODALES ═══════ */}
          {factureModal && (
            <FactureModal
              mode={factureModal.mode}
              facture={factureModal.facture}
              tiers={tiers}
              onTiersCreated={handleTiersCreated}
              onClose={() => setFactureModal(null)}
              onSaved={async () => { setFactureModal(null); await loadFactures(); }}
            />
          )}
          {viewModal && (
            <FactureViewModal factureId={viewModal.id} onClose={() => setViewModal(null)} onPdf={handlePdf} />
          )}
          {paiementModal && (
            <PaiementModal
              facture={paiementModal}
              onClose={() => setPaiementModal(null)}
              onSaved={async () => { setPaiementModal(null); await loadFactures(); }}
            />
          )}
          {avoirModal && (
            <AvoirModal
              facture={avoirModal}
              onClose={() => setAvoirModal(null)}
              onSaved={async () => { setAvoirModal(null); await loadFactures(); }}
            />
          )}
          {scanModal && (
            <ScanModal
              tiers={tiers}
              onTiersCreated={handleTiersCreated}
              onClose={() => setScanModal(false)}
              onSaved={async () => { setScanModal(false); await refreshAll(); }}
            />
          )}
        </>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   TABLE FACTURES — @tanstack/react-table, vivante, dans le DA
   ════════════════════════════════════════════════════════════════════════ */
const STATUT_ACCENT: Record<string, string> = {
  brouillon: '#F5C518', // jaune accent
  validee: '#2563EB',   // bleu
  payee: '#059669',     // vert
  annulee: '#DC2626',   // rouge
};

function FacturesTable({
  factures, tiersMap, onView, onPdf, onEdit, onValider, onAnnuler, onDelete, onPaiement, onAvoir,
}: {
  factures: Facture[];
  tiersMap: Map<string, Tiers>;
  onView: (f: Facture) => void;
  onPdf: (f: Facture) => void;
  onEdit: (f: Facture) => void;
  onValider: (f: Facture) => void;
  onAnnuler: (f: Facture) => void;
  onDelete: (f: Facture) => void;
  onPaiement: (f: Facture) => void;
  onAvoir: (f: Facture) => void;
}) {
  const columnHelper = createColumnHelper<Facture>();

  const columns = useMemo(() => [
    columnHelper.accessor('numero', {
      header: 'N°',
      cell: (info) => (
        <span className="font-mono font-semibold text-ink-900">{info.getValue() || 'Brouillon'}</span>
      ),
    }),
    columnHelper.accessor('type_document', {
      header: 'Type',
      cell: (info) => (
        <span className={info.getValue() === 'AVO' ? 'tag-danger' : 'tag'}>
          {info.getValue() === 'AVO' ? 'Avoir' : 'Facture'}
        </span>
      ),
    }),
    columnHelper.accessor('tiers_id', {
      header: 'Tiers',
      cell: (info) => {
        const t = tiersMap.get(info.getValue());
        return (
          <div className="flex items-center gap-2.5">
            <img
              src={tiersPhotoSrc(t)}
              alt=""
              className="h-8 w-8 rounded-md object-cover border border-ink-200 shrink-0"
              loading="lazy"
            />
            <span className="font-medium text-ink-900">{t?.nom || t?.raison_sociale || info.getValue()}</span>
          </div>
        );
      },
    }),
    columnHelper.accessor('date_emission', {
      header: 'Émission',
      cell: (info) => <span className="num text-ink-700">{info.getValue() || '—'}</span>,
    }),
    columnHelper.display({
      id: 'echeance',
      header: 'Échéance',
      cell: ({ row }) => <EcheanceCell facture={row.original} />,
    }),
    columnHelper.accessor('total_ttc', {
      header: 'Total TTC',
      cell: ({ row }) => <PrixCell facture={row.original} />,
    }),
    columnHelper.accessor('statut', {
      header: 'Statut',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <StatutTag statut={row.original.statut} />
          {row.original.statut === 'payee' && payeEnRetard(row.original) && <PayeRetardTag />}
        </div>
      ),
    }),
    columnHelper.display({
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const f = row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <IconBtn title="Voir" onClick={() => onView(f)}><Eye className="h-4 w-4" /></IconBtn>
            {(f.statut === 'validee' || f.statut === 'payee') && (
              <IconBtn title="PDF" onClick={() => onPdf(f)}><Download className="h-4 w-4" /></IconBtn>
            )}
            {f.statut === 'brouillon' && (
              <>
                <IconBtn title="Modifier" onClick={() => onEdit(f)}><Pencil className="h-4 w-4" /></IconBtn>
                <IconBtn title="Valider" tone="success" onClick={() => onValider(f)}><CheckCircle2 className="h-4 w-4" /></IconBtn>
                <IconBtn title="Annuler" onClick={() => onAnnuler(f)}><Ban className="h-4 w-4" /></IconBtn>
                <IconBtn title="Supprimer" tone="danger" onClick={() => onDelete(f)}><Trash2 className="h-4 w-4" /></IconBtn>
              </>
            )}
            {(f.statut === 'validee' || f.statut === 'payee') && f.type_document !== 'AVO' && (
              <>
                {f.statut === 'validee' && (
                  <IconBtn title="Marquer payée" tone="success" onClick={() => onPaiement(f)}><Wallet className="h-4 w-4" /></IconBtn>
                )}
                <IconBtn title="Générer un avoir" onClick={() => onAvoir(f)}><RotateCcw className="h-4 w-4" /></IconBtn>
              </>
            )}
          </div>
        );
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [tiersMap]);

  const table = useReactTable({
    data: factures,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-separate border-spacing-0">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="bg-ink-50">
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    className="text-left px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-500 border-b border-ink-200 first:pl-5 last:text-right last:pr-5"
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, i) => {
              const accent = STATUT_ACCENT[row.original.statut] ?? '#A8A29E';
              return (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(i * 0.025, 0.3) }}
                  className="group hover:bg-accent-50/40 transition-colors"
                  style={{ boxShadow: `inset 4px 0 0 ${accent}` }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-3 py-3 border-b border-ink-100 align-middle first:pl-5 last:pr-5"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* Prix mis en évidence */
function PrixCell({ facture }: { facture: Facture }) {
  const isAvoir = facture.type_document === 'AVO';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 font-mono font-bold tabular-nums text-sm ${
        isAvoir ? 'bg-red-50 text-danger' : 'bg-accent-100 text-ink-900'
      }`}
    >
      {formatFcfa(facture.total_ttc)}
    </span>
  );
}

/* Échéance surlignée selon proximité (affichage uniquement, valeurs backend).
   Pour les factures payées, on n'affiche plus l'échéance prévisionnelle mais,
   le cas échéant, le flag « payée en retard » fourni . */
function EcheanceCell({ facture }: { facture: Facture }) {
  if (facture.statut === 'payee') {
    return payeEnRetard(facture)
      ? <PayeRetardTag />
      : <span className="num text-ink-700">{facture.date_echeance || '—'}</span>;
  }

  const { tone, days, label } = echeanceInfo(facture);
  if (tone === 'none') return <span className="num text-ink-400">—</span>;
  if (tone === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-danger">
        <AlertCircle className="h-3.5 w-3.5" />
        {label}
        <span className="opacity-70">· en retard{days !== null ? ` (${Math.abs(days)} j)` : ''}</span>
      </span>
    );
  }
  if (tone === 'soon') {
    return (
      <motion.span
        animate={{ opacity: [1, 0.6, 1] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700"
      >
        <Clock className="h-3.5 w-3.5" />
        {label}
        <span className="opacity-70">· {days === 0 ? "aujourd'hui" : `dans ${days} j`}</span>
      </motion.span>
    );
  }
  return <span className="num text-ink-700">{label}</span>;
}

/* Badge « payée en retard » — basé STRICTEMENT sur paye_en_retard (backend). */
function PayeRetardTag() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
      <CalendarClock className="h-3.5 w-3.5" />
      Payée en retard
    </span>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   JOURNAL DES VENTES — le bouton « Aperçu » ouvre/masque + réglage Jour intégré
   ════════════════════════════════════════════════════════════════════════ */
function JournalVentesPanel({ defaultPeriode }: { defaultPeriode: string }) {
  const [periode, setPeriode] = useState(defaultPeriode);
  const [preview, setPreview] = useState<JournalVentesPreview | null>(null);
  const [open, setOpen] = useState(false);          // affichage de l'aperçu (toggle)
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [jour, setJour] = useState<string>(new Date().toISOString().slice(0, 10)); // aujourd'hui par défaut

  // Le bouton « Aperçu » fait tout : charge + affiche, et masque au clic suivant.
  const toggleApercu = async () => {
    if (open) { setOpen(false); return; }
    if (!periode) { toast.error('Choisis une période'); return; }
    if (preview && preview.periode === periode) { setOpen(true); return; }
    setLoading(true);
    try {
      const data = await facturationJournalVentesPreview(periode);
      setPreview(data);
      setOpen(true);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur aperçu journal');
      setPreview(null);
    } finally { setLoading(false); }
  };

  const handleExport = async () => {
    if (!periode) { toast.error('Choisis une période'); return; }
    setExporting(true);
    try {
      const { blob, filename } = await facturationExportJournalVentes(periode, 'xlsx');
      blobDownload(blob, filename);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur export');
    } finally { setExporting(false); }
  };

  // Filtre d'affichage par jour (sur les lignes renvoyées )
  const lignesAffichees = useMemo<JournalVentesLigne[]>(() => {
    if (!preview) return [];
    if (!jour) return preview.lignes;
    return preview.lignes.filter((l) => String(l.date).slice(0, 10) === jour);
  }, [preview, jour]);

  return (
    <section className="panel p-5 animate-slide-up">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
          style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}
        >
          <ListChecks className="h-4 w-4" strokeWidth={2.6} />
        </div>
        <div>
          <div className="label-micro">Comptabilité</div>
          <div className="font-display text-xl text-ink-900 leading-tight">Journal des ventes</div>
        </div>
      </div>

      <div className="flex items-end gap-3 flex-wrap">
        <FieldBox label="Période (YYYY-MM)">
          <input
            type="month"
            value={periode}
            onChange={(e) => { setPeriode(e.target.value); setOpen(false); }}
            className={inputCls}
          />
        </FieldBox>
        <Button onClick={toggleApercu} disabled={loading} className={open ? 'btn-accent' : 'btn-outline'}>
          {loading ? <Spinner className="h-4 w-4" /> : open ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {open ? "Masquer l'aperçu" : 'Aperçu'}
        </Button>
        <Button onClick={handleExport} disabled={exporting} className="btn-outline">
          {exporting ? <Spinner className="h-4 w-4" /> : <FileSpreadsheet className="h-4 w-4" />}
          Export Excel
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {open && preview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-4">
              {/* Réglage de l'aperçu intégré (pas de bouton superflu) */}
              <div className="flex items-end gap-3 flex-wrap mb-3">
                <FieldBox label="Jour affiché">
                  <input type="date" value={jour} onChange={(e) => setJour(e.target.value)} className={inputCls} />
                </FieldBox>
                <span className="tag mb-1">{preview.nb_lignes} ligne(s) au total</span>
                <span className="tag-accent mb-1">Débit : {formatFcfa(preview.total_debit)}</span>
                <span className="tag-accent mb-1">Crédit : {formatFcfa(preview.total_credit)}</span>
                <span className="tag mb-1">Affichées : {lignesAffichees.length}</span>
              </div>

              {lignesAffichees.length > 0 ? (
                <JournalTable lignes={lignesAffichees} />
              ) : (
                <p className="text-sm text-ink-500 py-4">Aucune écriture pour le jour sélectionné.</p>
              )}

              <p className="text-[11px] text-ink-500 mt-2">
                L'aperçu se limite au jour choisi (aujourd'hui par défaut). Les totaux et l'export Excel restent sur le mois complet.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function JournalTable({ lignes }: { lignes: JournalVentesLigne[] }) {
  const columnHelper = createColumnHelper<JournalVentesLigne>();
  const columns = useMemo(() => [
    columnHelper.accessor('date', { header: 'Date', cell: (i) => <span className="num text-ink-700">{i.getValue()}</span> }),
    columnHelper.accessor('piece', { header: 'N° Pièce', cell: (i) => <span className="font-mono">{i.getValue()}</span> }),
    columnHelper.accessor('compte', { header: 'Compte', cell: (i) => <span className="font-mono text-ink-900">{i.getValue()}</span> }),
    columnHelper.accessor('libelle', { header: 'Libellé', cell: (i) => <span className="text-ink-900">{i.getValue()}</span> }),
    columnHelper.accessor('debit', {
      header: 'Débit',
      cell: (i) => i.getValue() ? <span className="inline-flex rounded-md bg-accent-100 px-2 py-0.5 font-mono font-semibold text-ink-900">{formatFcfa(i.getValue())}</span> : <span className="text-ink-300">—</span>,
    }),
    columnHelper.accessor('credit', {
      header: 'Crédit',
      cell: (i) => i.getValue() ? <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 font-mono font-semibold text-emerald-700">{formatFcfa(i.getValue())}</span> : <span className="text-ink-300">—</span>,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], []);

  const table = useReactTable({ data: lignes, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <div className="overflow-auto rounded-md border border-ink-200 max-h-[420px]">
      <table className="w-full text-sm border-separate border-spacing-0">
        <thead className="sticky top-0 z-10">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="bg-ink-50">
              {hg.headers.map((h) => (
                <th key={h.id} className="text-left px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink-500 border-b border-ink-200">
                  {flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row, i) => (
            <motion.tr
              key={row.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, delay: Math.min(i * 0.015, 0.25) }}
              className="hover:bg-accent-50/40 transition-colors"
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-3 py-2 border-b border-ink-100">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MODALE SCAN
   ════════════════════════════════════════════════════════════════════════ */
function ScanModal({
  tiers, onTiersCreated, onClose, onSaved,
}: {
  tiers: Tiers[];
  onTiersCreated: (t: Tiers) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [analysed, setAnalysed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confiance, setConfiance] = useState<number | null>(null);
  const [avertissements, setAvertissements] = useState<string[]>([]);
  const [tiersStatusLabel, setTiersStatusLabel] = useState<string>('');
  const [tiersId, setTiersId] = useState('');
  const [showNewTiers, setShowNewTiers] = useState(false);
  const [dateEmission, setDateEmission] = useState(new Date().toISOString().slice(0, 10));
  const [dateEcheance, setDateEcheance] = useState('');
  const [conditions, setConditions] = useState('');
  const [notes, setNotes] = useState('');
  const [lignes, setLignes] = useState<LigneScanBody[]>([emptyLigneScan()]);

  const onPickFile = (f: File | null) => {
    setFile(f);
    setAnalysed(false);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const findTiersByNinea = (ninea?: string | null): Tiers | undefined => {
    if (!ninea) return undefined;
    const norm = String(ninea).trim().toLowerCase();
    if (!norm) return undefined;
    return tiers.find((t) => (t.ninea || '').trim().toLowerCase() === norm);
  };

  const handleScan = async () => {
    if (!file) { toast.error('Choisis l’image de la facture'); return; }
    setScanning(true);
    try {
      const res: any = await facturationScan(file);
      const conf = typeof res?.confiance_globale === 'number' ? Math.round(res.confiance_globale * 100) : null;
      setConfiance(conf);
      setAvertissements(Array.isArray(res?.avertissements) ? res.avertissements : []);
      const brouillon = res?.brouillon_facture ?? {};
      const detecte = brouillon?.tiers_detecte ?? {};
      const corr = res?.correspondance_tiers ?? {};
      const champs = res?.champs_detectes ?? {};
      if (brouillon?.date_emission) setDateEmission(String(brouillon.date_emission));
      if (brouillon?.notes) setNotes(String(brouillon.notes));
      const lignesSource: any[] =
        (Array.isArray(res?.lignes_detectees) && res.lignes_detectees.length > 0
          ? res.lignes_detectees
          : Array.isArray(brouillon?.lignes) ? brouillon.lignes : []) || [];
      if (lignesSource.length > 0) {
        setLignes(lignesSource.map((l) => ({
          description: String(l?.description ?? ''),
          quantite: Number(l?.quantite ?? 1),
          prix_unitaire_ht: Number(l?.prix_unitaire_ht ?? 0),
          taux_tva: Number(l?.taux_tva ?? 18),
          compte_comptable: String(l?.compte_comptable ?? '706000'),
        })));
      } else {
        setLignes([emptyLigneScan()]);
      }
      const ninea = detecte?.ninea ?? champs?.ninea ?? null;
      if (corr?.trouve && corr?.tiers_id) {
        setTiersId(String(corr.tiers_id));
        setTiersStatusLabel('Client identifié automatiquement.');
      } else {
        const existing = findTiersByNinea(ninea);
        if (existing) {
          setTiersId(existing.id);
          setTiersStatusLabel(`Client existant retrouvé : ${existing.nom || existing.raison_sociale || existing.id}.`);
        } else {
          const body: TiersCreateBody = {
            type_tiers: 'client',
            nom: String(detecte?.nom ?? champs?.nom_fournisseur ?? 'Client scanné'),
            ninea: ninea ? String(ninea) : undefined,
            adresse: detecte?.adresse ? String(detecte.adresse) : (champs?.adresse ? String(champs.adresse) : ''),
            telephone: detecte?.telephone ? String(detecte.telephone) : (champs?.telephone ? String(champs.telephone) : ''),
            email: '',
          };
          try {
            const created = await facturationTiersCreate(body);
            onTiersCreated(created);
            setTiersId(created.id);
            setTiersStatusLabel(`Nouveau client créé : ${created.nom || created.raison_sociale || created.id}.`);
          } catch (e: any) {
            setTiersStatusLabel('Client non identifié — sélectionne-le ou crée-le ci-dessous.');
            toast.error(e?.message ?? 'Impossible de créer le client détecté');
          }
        }
      }
      setAnalysed(true);
      toast.success('Facture analysée');
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur lors de l’analyse');
    } finally { setScanning(false); }
  };

  const updateLigne = (i: number, patch: Partial<LigneScanBody>) =>
    setLignes((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addLigne = () => setLignes((prev) => [...prev, emptyLigneScan()]);
  const removeLigne = (i: number) => setLignes((prev) => prev.filter((_, idx) => idx !== i));

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tiersId) { toast.error('Sélectionne ou crée un client'); return; }
    setConfirming(true);
    const body: ConfirmerScanBody = {
      tiers_id: tiersId,
      date_emission: dateEmission,
      date_echeance: dateEcheance || undefined,
      conditions_paiement: conditions || undefined,
      notes: notes || undefined,
      lignes,
    };
    try {
      await facturationScanConfirmer(body);
      toast.success('Facture créée depuis le scan');
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur création de la facture');
    } finally { setConfirming(false); }
  };

  return createPortal(
    <ModalShell title="Scanner une facture" onClose={onClose} wide>
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <span className="label-micro">Photo / image de la facture</span>
            <label className="mt-1 flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-ink-300 bg-ink-50/60 px-4 py-8 text-center cursor-pointer hover:bg-ink-50 transition-colors">
              <Upload className="h-6 w-6 text-ink-400" />
              <span className="text-sm text-ink-600">
                {file ? file.name : 'Cliquer pour choisir une image (JPG, PNG, PDF)'}
              </span>
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => onPickFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <div className="flex items-center justify-center rounded-md border border-ink-200 bg-white overflow-hidden min-h-[160px]">
            {preview ? (
              <img src={preview} alt="Aperçu facture" className="max-h-48 object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-ink-400">
                <ImageIcon className="h-7 w-7" />
                <span className="text-xs">Aucun aperçu</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="button" onClick={handleScan} disabled={!file || scanning} className="btn-accent">
            {scanning ? <Spinner className="h-4 w-4" /> : <ScanLine className="h-4 w-4" />}
            {scanning ? 'Analyse en cours…' : 'Analyser'}
          </Button>
        </div>

        {analysed && (
          <div className="rounded-md border border-ink-200 bg-ink-50/60 p-4 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="tag-accent inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Analyse terminée
              </span>
              {confiance !== null && <span className="tag">Fiabilité : {confiance}%</span>}
            </div>
            {tiersStatusLabel && (
              <div className="flex items-center gap-2 text-sm text-ink-700">
                <CheckCircle className="h-4 w-4 text-success shrink-0" />
                <span>{tiersStatusLabel}</span>
              </div>
            )}
            {avertissements.length > 0 && (
              <ul className="space-y-1.5">
                {avertissements.map((a, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-ink-600">
                    <AlertTriangle className="h-4 w-4 text-accent-600 shrink-0 mt-0.5" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-ink-500">Vérifie et complète les informations ci-dessous avant de valider.</p>
          </div>
        )}

        {analysed && (
          <form onSubmit={handleConfirm} className="space-y-5 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldBox label="Client" full>
                <div className="flex items-center gap-2">
                  <select value={tiersId} onChange={(e) => setTiersId(e.target.value)} className={selectCls}>
                    <option value="">{tiers.length === 0 ? '— Aucun client, créez-en un —' : '— Sélectionner —'}</option>
                    {tiers.map((t) => (
                      <option key={t.id} value={t.id}>{t.nom || t.raison_sociale || t.id}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowNewTiers((v) => !v)}
                    title="Nouveau client"
                    className="h-9 shrink-0 rounded-md border border-ink-200 bg-white px-2.5 inline-flex items-center gap-1.5 text-sm text-ink-700 hover:bg-ink-50 transition-colors"
                  >
                    <UserPlus className="h-4 w-4" /> Nouveau
                  </button>
                </div>
              </FieldBox>
              <FieldBox label="Date d'émission">
                <input type="date" value={dateEmission} onChange={(e) => setDateEmission(e.target.value)} className={inputCls} required />
              </FieldBox>
              <FieldBox label="Date d'échéance">
                <input type="date" value={dateEcheance} onChange={(e) => setDateEcheance(e.target.value)} className={inputCls} />
              </FieldBox>
            </div>

            {showNewTiers && (
              <NewTiersInline
                onCancel={() => setShowNewTiers(false)}
                onCreated={(t) => { onTiersCreated(t); setTiersId(t.id); setShowNewTiers(false); }}
              />
            )}

            <FieldBox label="Conditions de paiement" full>
              <input value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="ex: Net 30 jours" className={inputCls} />
            </FieldBox>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="label-micro">Lignes</span>
                <button type="button" onClick={addLigne} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-ink-900">
                  <Plus className="h-3 w-3" /> Ajouter une ligne
                </button>
              </div>
              <div className="overflow-x-auto rounded-md border border-ink-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-ink-50 text-left">
                      <th className="px-2 py-2 font-semibold text-ink-600 text-xs">Description</th>
                      <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-24">Qté</th>
                      <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-32">PU HT</th>
                      <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-24">TVA %</th>
                      <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-32">Compte</th>
                      <th className="px-2 py-2 w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {lignes.map((l, i) => (
                      <tr key={i} className="border-t border-ink-100">
                        <td className="px-2 py-2"><input value={l.description} onChange={(e) => updateLigne(i, { description: e.target.value })} className={inputCls} placeholder="Désignation" required /></td>
                        <td className="px-2 py-2"><input type="number" step="any" value={l.quantite} onChange={(e) => updateLigne(i, { quantite: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                        <td className="px-2 py-2"><input type="number" step="any" value={l.prix_unitaire_ht} onChange={(e) => updateLigne(i, { prix_unitaire_ht: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                        <td className="px-2 py-2"><input type="number" step="any" value={l.taux_tva} onChange={(e) => updateLigne(i, { taux_tva: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                        <td className="px-2 py-2"><input value={l.compte_comptable} onChange={(e) => updateLigne(i, { compte_comptable: e.target.value })} className={`${inputCls} font-mono`} /></td>
                        <td className="px-2 py-2 text-center">
                          {lignes.length > 1 && (
                            <button type="button" onClick={() => removeLigne(i)} className="text-ink-400 hover:text-danger" aria-label="Retirer la ligne">
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-ink-500 mt-1.5">Les totaux (HT, TVA, TTC) sont calculés automatiquement à la validation.</p>
            </div>

            <FieldBox label="Notes" full>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputCls} h-auto min-h-[80px] py-2`} placeholder="Notes internes…" />
            </FieldBox>

            <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
              <Button type="button" onClick={onClose} disabled={confirming} className="btn-outline">Annuler</Button>
              <Button type="submit" disabled={confirming} className="btn-accent">
                {confirming ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                Créer la facture
              </Button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>,
    window.document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MODALE FACTURE — création / édition
   ════════════════════════════════════════════════════════════════════════ */
function FactureModal({
  mode, facture, tiers, onTiersCreated, onClose, onSaved,
}: {
  mode: 'create' | 'edit';
  facture?: Facture;
  tiers: Tiers[];
  onTiersCreated: (t: Tiers) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [tiersId, setTiersId] = useState(facture?.tiers_id || '');
  const [showNewTiers, setShowNewTiers] = useState(false);
  const [dateEmission, setDateEmission] = useState(facture?.date_emission || new Date().toISOString().slice(0, 10));
  const [dateEcheance, setDateEcheance] = useState(facture?.date_echeance || '');
  const [conditions, setConditions] = useState(facture?.conditions_paiement || '');
  const [notes, setNotes] = useState(facture?.notes || '');
  const [lignes, setLignes] = useState<LigneBody[]>(
    facture?.lignes && facture.lignes.length > 0
      ? facture.lignes.map((l) => ({
          description: l.description, quantite: l.quantite, prix_unitaire_ht: l.prix_unitaire_ht,
          taux_tva: l.taux_tva, compte_comptable: l.compte_comptable,
        }))
      : [emptyLigne()],
  );
  const [saving, setSaving] = useState(false);

  const updateLigne = (i: number, patch: Partial<LigneBody>) =>
    setLignes((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addLigne = () => setLignes((prev) => [...prev, emptyLigne()]);
  const removeLigne = (i: number) => setLignes((prev) => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tiersId) { toast.error('Sélectionne ou crée un client'); return; }
    setSaving(true);
    const body: FactureBody = {
      tiers_id: tiersId,
      date_emission: dateEmission,
      date_echeance: dateEcheance || undefined,
      conditions_paiement: conditions || undefined,
      notes: notes || undefined,
      lignes,
    };
    try {
      if (mode === 'create') {
        await facturationFactureCreate(body);
        toast.success('Brouillon créé');
      } else if (facture) {
        await facturationFactureUpdate(facture.id, body);
        toast.success('Facture modifiée');
      }
      await onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur enregistrement');
    } finally { setSaving(false); }
  };

  return createPortal(
    <ModalShell title={mode === 'create' ? 'Nouvelle facture' : 'Modifier la facture'} onClose={onClose} wide>
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FieldBox label="Client" full>
            <div className="flex items-center gap-2">
              <select value={tiersId} onChange={(e) => setTiersId(e.target.value)} className={selectCls}>
                <option value="">{tiers.length === 0 ? '— Aucun client, créez-en un —' : '— Sélectionner —'}</option>
                {tiers.map((t) => (
                  <option key={t.id} value={t.id}>{t.nom || t.raison_sociale || t.id}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewTiers((v) => !v)}
                title="Nouveau client"
                className="h-9 shrink-0 rounded-md border border-ink-200 bg-white px-2.5 inline-flex items-center gap-1.5 text-sm text-ink-700 hover:bg-ink-50 transition-colors"
              >
                <UserPlus className="h-4 w-4" /> Nouveau
              </button>
            </div>
          </FieldBox>
          <FieldBox label="Date d'émission">
            <input type="date" value={dateEmission} onChange={(e) => setDateEmission(e.target.value)} className={inputCls} required />
          </FieldBox>
          <FieldBox label="Date d'échéance">
            <input type="date" value={dateEcheance} onChange={(e) => setDateEcheance(e.target.value)} className={inputCls} />
          </FieldBox>
        </div>

        {showNewTiers && (
          <NewTiersInline
            onCancel={() => setShowNewTiers(false)}
            onCreated={(t) => { onTiersCreated(t); setTiersId(t.id); setShowNewTiers(false); }}
          />
        )}

        <FieldBox label="Conditions de paiement" full>
          <input value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="ex: Net 30 jours" className={inputCls} />
        </FieldBox>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="label-micro">Lignes</span>
            <button type="button" onClick={addLigne} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-ink-900">
              <Plus className="h-3 w-3" /> Ajouter une ligne
            </button>
          </div>
          <div className="overflow-x-auto rounded-md border border-ink-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-ink-50 text-left">
                  <th className="px-2 py-2 font-semibold text-ink-600 text-xs">Description</th>
                  <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-24">Qté</th>
                  <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-32">PU HT</th>
                  <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-24">TVA %</th>
                  <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-32">Compte</th>
                  <th className="px-2 py-2 w-10" />
                </tr>
              </thead>
              <tbody>
                {lignes.map((l, i) => (
                  <tr key={i} className="border-t border-ink-100">
                    <td className="px-2 py-2"><input value={l.description} onChange={(e) => updateLigne(i, { description: e.target.value })} className={inputCls} placeholder="Désignation" required /></td>
                    <td className="px-2 py-2"><input type="number" step="any" value={l.quantite} onChange={(e) => updateLigne(i, { quantite: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                    <td className="px-2 py-2"><input type="number" step="any" value={l.prix_unitaire_ht} onChange={(e) => updateLigne(i, { prix_unitaire_ht: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                    <td className="px-2 py-2"><input type="number" step="any" value={l.taux_tva} onChange={(e) => updateLigne(i, { taux_tva: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                    <td className="px-2 py-2"><input value={l.compte_comptable} onChange={(e) => updateLigne(i, { compte_comptable: e.target.value })} className={`${inputCls} font-mono`} /></td>
                    <td className="px-2 py-2 text-center">
                      {lignes.length > 1 && (
                        <button type="button" onClick={() => removeLigne(i)} className="text-ink-400 hover:text-danger" aria-label="Retirer la ligne">
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-ink-500 mt-1.5">Les totaux (HT, TVA, TTC) sont calculés à l'enregistrement.</p>
        </div>

        <FieldBox label="Notes" full>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputCls} h-auto min-h-[80px] py-2`} placeholder="Notes internes…" />
        </FieldBox>

        <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
          <Button type="button" onClick={onClose} disabled={saving} className="btn-outline">Annuler</Button>
          <Button type="submit" disabled={saving} className="btn-accent">
            {saving ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {mode === 'create' ? 'Créer le brouillon' : 'Enregistrer'}
          </Button>
        </div>
      </form>
    </ModalShell>,
    window.document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   NOUVEAU CLIENT INLINE
   ════════════════════════════════════════════════════════════════════════ */
function NewTiersInline({
  onCreated, onCancel,
}: {
  onCreated: (t: Tiers) => void;
  onCancel: () => void;
}) {
  const [typeTiers, setTypeTiers] = useState<string>('client');
  const [nom, setNom] = useState('');
  const [raisonSociale, setRaisonSociale] = useState('');
  const [ninea, setNinea] = useState('');
  const [adresse, setAdresse] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [secteur, setSecteur] = useState('');
  const [categorie, setCategorie] = useState('');
  const [secteurs, setSecteurs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [createdTiers, setCreatedTiers] = useState<Tiers | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoUploaded, setPhotoUploaded] = useState(false);

  useEffect(() => {
    facturationSecteurs()
      .then((s) => setSecteurs(Array.isArray(s) ? s : []))
      .catch(() => setSecteurs([]));
  }, []);

  const onPickPhoto = (f: File | null) => {
    setPhotoFile(f);
    setPhotoUploaded(false);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(f ? URL.createObjectURL(f) : null);
  };

  const handleCreate = async () => {
    if (!nom.trim()) { toast.error('Le nom du client est requis'); return; }
    setSaving(true);
    const body: TiersCreateBody = {
      type_tiers: typeTiers,
      nom: nom.trim(),
      raison_sociale: raisonSociale || undefined,
      ninea: ninea || undefined,
      adresse: adresse || '',
      telephone: telephone || '',
      email: email || '',
      secteur: secteur || undefined,
      categorie: categorie || undefined,
    };
    try {
      const created = await facturationTiersCreate(body);
      toast.success('Client créé');
      setCreatedTiers(created);
      onCreated(created);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur création client');
    } finally { setSaving(false); }
  };

  const handleUploadPhoto = async () => {
    if (!createdTiers || !photoFile) return;
    setPhotoBusy(true);
    try {
      await facturationUploadPhotoTiers(createdTiers.id, photoFile);
      toast.success('Photo enregistrée');
      setPhotoUploaded(true);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur envoi photo');
    } finally { setPhotoBusy(false); }
  };

  const handleDeletePhoto = async () => {
    if (!createdTiers) return;
    setPhotoBusy(true);
    try {
      await facturationDeletePhotoTiers(createdTiers.id);
      toast.success('Photo supprimée');
      setPhotoUploaded(false);
      onPickPhoto(null);
    } catch (e: any) {
      toast.error(e?.message ?? 'Erreur suppression photo');
    } finally { setPhotoBusy(false); }
  };

  return (
    <div className="rounded-md border border-ink-200 bg-ink-50/60 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="label-micro flex items-center gap-1.5"><UserPlus className="h-3 w-3" /> Nouveau client</span>
        <button type="button" onClick={onCancel} className="text-ink-400 hover:text-ink-900" aria-label="Fermer">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FieldBox label="Type de tiers" full>
          <select value={typeTiers} onChange={(e) => setTypeTiers(e.target.value)} className={selectCls} disabled={!!createdTiers}>
            <option value="client">Client</option>
            <option value="fournisseur">Fournisseur</option>
          </select>
        </FieldBox>
        <FieldBox label="Secteur" full>
          <select value={secteur} onChange={(e) => setSecteur(e.target.value)} className={selectCls} disabled={!!createdTiers}>
            <option value="">— Aucun —</option>
            {secteurs.map((s, idx) => {
              const o = secteurOption(s);
              return <option key={`${o.value}-${idx}`} value={o.value}>{o.label}</option>;
            })}
          </select>
        </FieldBox>
        <FieldBox label="Catégorie" full>
          <input value={categorie} onChange={(e) => setCategorie(e.target.value)} className={inputCls} disabled={!!createdTiers} />
        </FieldBox>
        <FieldBox label="Nom" full>
          <input value={nom} onChange={(e) => setNom(e.target.value)} className={inputCls} placeholder="Nom du client" disabled={!!createdTiers} />
        </FieldBox>
        <FieldBox label="Raison sociale" full>
          <input value={raisonSociale} onChange={(e) => setRaisonSociale(e.target.value)} className={inputCls} disabled={!!createdTiers} />
        </FieldBox>
        <FieldBox label="NINEA / RCCM" full>
          <input value={ninea} onChange={(e) => setNinea(e.target.value)} className={inputCls} disabled={!!createdTiers} />
        </FieldBox>
        <FieldBox label="Téléphone" full>
          <input value={telephone} onChange={(e) => setTelephone(e.target.value)} className={inputCls} disabled={!!createdTiers} />
        </FieldBox>
        <FieldBox label="Adresse" full>
          <input value={adresse} onChange={(e) => setAdresse(e.target.value)} className={inputCls} disabled={!!createdTiers} />
        </FieldBox>
        <FieldBox label="Email" full>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} disabled={!!createdTiers} />
        </FieldBox>
      </div>

      {!createdTiers ? (
        <div className="flex justify-end gap-2">
          <Button type="button" onClick={onCancel} disabled={saving} className="btn-outline">Annuler</Button>
          <Button type="button" onClick={handleCreate} disabled={saving} className="btn-accent">
            {saving ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            Créer le client
          </Button>
        </div>
      ) : (
        <div className="rounded-md border border-ink-200 bg-white p-3 space-y-3">
          <span className="label-micro flex items-center gap-1.5"><Camera className="h-3 w-3" /> Photo / logo du client</span>
          <div className="flex items-center gap-3">
            <img src={photoPreview || tiersPhotoSrc(createdTiers)} alt="" className="h-14 w-14 rounded-md object-cover border border-ink-200" />
            <label className="inline-flex items-center gap-1.5 h-9 rounded-md border border-ink-200 bg-white px-3 text-sm text-ink-700 hover:bg-ink-50 cursor-pointer transition-colors">
              <ImageIcon className="h-4 w-4" /> Choisir
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onPickPhoto(e.target.files?.[0] ?? null)} />
            </label>
            <Button type="button" onClick={handleUploadPhoto} disabled={!photoFile || photoBusy} className="btn-accent">
              {photoBusy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
              Enregistrer
            </Button>
            {photoUploaded && (
              <Button type="button" onClick={handleDeletePhoto} disabled={photoBusy} className="btn-outline">
                <Trash2 className="h-4 w-4" /> Supprimer
              </Button>
            )}
          </div>
          <p className="text-[11px] text-ink-500">Sans photo, une image par défaut est utilisée selon le type de tiers.</p>
          <div className="flex justify-end">
            <Button type="button" onClick={onCancel} className="btn-outline">Terminer</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MODALE VUE FACTURE
   ════════════════════════════════════════════════════════════════════════ */
function FactureViewModal({
  factureId, onClose, onPdf,
}: {
  factureId: string;
  onClose: () => void;
  onPdf: (f: Facture) => void;
}) {
  const [facture, setFacture] = useState<Facture | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    facturationFactureGet(factureId)
      .then((f) => { if (active) setFacture(f); })
      .catch((e: any) => { toast.error(e?.message ?? 'Erreur chargement'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [factureId]);

  return createPortal(
    <ModalShell
      title={facture?.numero ? `Facture ${facture.numero}` : 'Détail de la facture'}
      onClose={onClose}
      wide
      headerAction={
        facture && (facture.statut === 'validee' || facture.statut === 'payee') ? (
          <Button type="button" onClick={() => onPdf(facture)} className="btn-outline">
            <Download className="h-4 w-4" /> PDF
          </Button>
        ) : undefined
      }
    >
      <div className="p-6 space-y-5">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-ink-500">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Chargement…
          </div>
        ) : !facture ? (
          <p className="text-sm text-ink-500">Facture introuvable.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Info label="Statut">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <StatutTag statut={facture.statut} />
                  {facture.statut === 'payee' && payeEnRetard(facture) && <PayeRetardTag />}
                </span>
              </Info>
              <Info label="Type">{facture.type_document === 'AVO' ? 'Avoir' : 'Facture'}</Info>
              <Info label="Émission">{facture.date_emission || '—'}</Info>
              <Info label="Échéance"><EcheanceCell facture={facture} /></Info>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Info label="Tiers">
                <span className="flex items-center gap-2.5">
                  <img src={tiersPhotoSrc(facture.tiers)} alt="" className="h-8 w-8 rounded-md object-cover border border-ink-200 shrink-0" />
                  <span>{facture.tiers?.nom || facture.tiers?.raison_sociale || facture.tiers_id}</span>
                </span>
              </Info>
              <Info label="Conditions">{facture.conditions_paiement || '—'}</Info>
            </div>

            {facture.lignes && facture.lignes.length > 0 && (
              <div className="overflow-hidden rounded-md border border-ink-200">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Qté</th>
                      <th>PU HT</th>
                      <th>TVA</th>
                      <th>Total HT</th>
                      <th>Total TTC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facture.lignes.map((l) => (
                      <tr key={l.id}>
                        <td className="font-medium text-ink-900">{l.description}</td>
                        <td className="num">{l.quantite}</td>
                        <td className="num font-mono">{formatFcfa(l.prix_unitaire_ht)}</td>
                        <td className="num">{l.taux_tva}%</td>
                        <td className="num font-mono">{formatFcfa(l.montant_ht)}</td>
                        <td className="num font-mono font-semibold text-ink-900">{formatFcfa(l.montant_ttc)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="ml-auto w-full sm:w-72 space-y-1.5">
              <TotalRow label="Total HT" value={formatFcfa(facture.total_ht)} />
              <TotalRow label="Total TVA" value={formatFcfa(facture.total_tva)} />
              <div className="flex items-center justify-between rounded-md px-3 py-2 text-white font-display"
                style={{ background: 'linear-gradient(135deg, #2F2D24 0%, #0F0E0A 100%)' }}>
                <span>TOTAL TTC</span>
                <span className="font-mono">{formatFcfa(facture.total_ttc)}</span>
              </div>
            </div>

            {(facture.mode_paiement || facture.date_paiement) && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Info label="Mode paiement">{facture.mode_paiement || '—'}</Info>
                <Info label="Date paiement">
                  <span className="flex items-center gap-1.5 flex-wrap">
                    {facture.date_paiement || '—'}
                    {payeEnRetard(facture) && <PayeRetardTag />}
                  </span>
                </Info>
                <Info label="Référence">{facture.reference_paiement || '—'}</Info>
              </div>
            )}

            {facture.notes && <Info label="Notes" full>{facture.notes}</Info>}
          </>
        )}
      </div>
    </ModalShell>,
    window.document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MODALE PAIEMENT
   ════════════════════════════════════════════════════════════════════════ */
function PaiementModal({
  facture, onClose, onSaved,
}: {
  facture: Facture;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [mode, setMode] = useState<ModePaiement>('virement');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const body: PaiementBody = {
      mode_paiement: mode,
      date_paiement: date,
      reference: reference || undefined,
    };
    try {
      await facturationFacturePayer(facture.id, body);
      toast.success('Facture marquée payée');
      await onSaved();
    } catch (e: any) { toast.error(e?.message ?? 'Erreur paiement'); }
    finally { setSaving(false); }
  };

  return createPortal(
    <ModalShell title={`Paiement — ${facture.numero || facture.id}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <FieldBox label="Mode de paiement" full>
          <select value={mode} onChange={(e) => setMode(e.target.value as ModePaiement)} className={selectCls}>
            {MODES_PAIEMENT.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </FieldBox>
        <FieldBox label="Date de paiement" full>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} required />
        </FieldBox>
        <FieldBox label="Référence (optionnel)" full>
          <input value={reference} onChange={(e) => setReference(e.target.value)} className={inputCls} placeholder="N° transaction, chèque…" />
        </FieldBox>
        <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
          <Button type="button" onClick={onClose} disabled={saving} className="btn-outline">Annuler</Button>
          <Button type="submit" disabled={saving} className="btn-accent">
            {saving ? <Spinner className="h-4 w-4" /> : <Wallet className="h-4 w-4" />}
            Confirmer le paiement
          </Button>
        </div>
      </form>
    </ModalShell>,
    window.document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   MODALE AVOIR
   ════════════════════════════════════════════════════════════════════════ */
function AvoirModal({
  facture, onClose, onSaved,
}: {
  facture: Facture;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [motif, setMotif] = useState('');
  const [partiel, setPartiel] = useState(false);
  const [lignes, setLignes] = useState<LigneBody[]>([emptyLigne()]);
  const [saving, setSaving] = useState(false);

  const updateLigne = (i: number, patch: Partial<LigneBody>) =>
    setLignes((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addLigne = () => setLignes((prev) => [...prev, emptyLigne()]);
  const removeLigne = (i: number) => setLignes((prev) => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!motif.trim()) { toast.error('Indique un motif'); return; }
    setSaving(true);
    const body: AvoirBody = {
      motif: motif.trim(),
      lignes_avoir: partiel ? lignes : undefined,
    };
    try {
      await facturationFactureAvoir(facture.id, body);
      toast.success('Avoir généré');
      await onSaved();
    } catch (e: any) { toast.error(e?.message ?? 'Erreur génération avoir'); }
    finally { setSaving(false); }
  };

  return createPortal(
    <ModalShell title={`Avoir sur ${facture.numero || facture.id}`} onClose={onClose} wide={partiel}>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <FieldBox label="Motif" full>
          <input value={motif} onChange={(e) => setMotif(e.target.value)} className={inputCls} placeholder="Raison de l'avoir" required />
        </FieldBox>
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input type="checkbox" checked={partiel} onChange={(e) => setPartiel(e.target.checked)}
            className="w-4 h-4 rounded border-ink-300 text-accent-500 focus:ring-accent-400" />
          Avoir partiel (sinon avoir total — annule toute la facture)
        </label>

        {partiel && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="label-micro">Lignes de l'avoir</span>
              <button type="button" onClick={addLigne} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-600 hover:text-ink-900">
                <Plus className="h-3 w-3" /> Ajouter
              </button>
            </div>
            <div className="overflow-x-auto rounded-md border border-ink-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-ink-50 text-left">
                    <th className="px-2 py-2 font-semibold text-ink-600 text-xs">Description</th>
                    <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-24">Qté</th>
                    <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-32">PU HT</th>
                    <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-24">TVA %</th>
                    <th className="px-2 py-2 font-semibold text-ink-600 text-xs w-32">Compte</th>
                    <th className="px-2 py-2 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((l, i) => (
                    <tr key={i} className="border-t border-ink-100">
                      <td className="px-2 py-2"><input value={l.description} onChange={(e) => updateLigne(i, { description: e.target.value })} className={inputCls} required /></td>
                      <td className="px-2 py-2"><input type="number" step="any" value={l.quantite} onChange={(e) => updateLigne(i, { quantite: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                      <td className="px-2 py-2"><input type="number" step="any" value={l.prix_unitaire_ht} onChange={(e) => updateLigne(i, { prix_unitaire_ht: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                      <td className="px-2 py-2"><input type="number" step="any" value={l.taux_tva} onChange={(e) => updateLigne(i, { taux_tva: Number(e.target.value) })} className={`${inputCls} text-right`} /></td>
                      <td className="px-2 py-2"><input value={l.compte_comptable} onChange={(e) => updateLigne(i, { compte_comptable: e.target.value })} className={`${inputCls} font-mono`} /></td>
                      <td className="px-2 py-2 text-center">
                        {lignes.length > 1 && (
                          <button type="button" onClick={() => removeLigne(i)} className="text-ink-400 hover:text-danger" aria-label="Retirer">
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p className="text-[11px] text-ink-500">
          L'avoir est validé automatiquement (numéro + QR). La facture d'origine n'est jamais modifiée.
        </p>

        <div className="flex justify-end gap-3 pt-4 border-t border-ink-200">
          <Button type="button" onClick={onClose} disabled={saving} className="btn-outline">Annuler</Button>
          <Button type="submit" disabled={saving} className="btn-accent">
            {saving ? <Spinner className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
            Générer l'avoir
          </Button>
        </div>
      </form>
    </ModalShell>,
    window.document.body,
  );
}

/* ════════════════════════════════════════════════════════════════════════
   COMPOSANTS UI
   ════════════════════════════════════════════════════════════════════════ */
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

const COUNTER_TONE: Record<string, { grad: string; ring: string }> = {
  neutral: { grad: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', ring: 'border-ink-200' },
  draft:   { grad: 'linear-gradient(135deg, #FDE68A 0%, #F59E0B 100%)', ring: 'border-amber-200' },
  valid:   { grad: 'linear-gradient(135deg, #93C5FD 0%, #2563EB 100%)', ring: 'border-blue-200' },
  paid:    { grad: 'linear-gradient(135deg, #6EE7B7 0%, #059669 100%)', ring: 'border-emerald-200' },
};

function CounterCard({
  label, value, icon: Icon, tone = 'neutral',
}: { label: string; value: number; icon: any; tone?: 'neutral' | 'draft' | 'valid' | 'paid' }) {
  const t = COUNTER_TONE[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex items-center gap-3 rounded-lg border bg-white px-4 py-3 shadow-flat panel-hover ${t.ring}`}
    >
      <div className="h-10 w-10 rounded-md flex items-center justify-center shadow-raise" style={{ background: t.grad }}>
        <Icon className="h-5 w-5 text-white" strokeWidth={2.4} />
      </div>
      <div className="min-w-0">
        <div className="label-micro">{label}</div>
        <div className="font-mono text-2xl font-bold tabular-nums text-ink-900">{value}</div>
      </div>
    </motion.div>
  );
}

/* Statuts colorés + icône (plus de fade) */
const STATUT_STYLE: Record<string, { cls: string; icon: any; label: string }> = {
  brouillon: { cls: 'bg-amber-50 text-amber-700 border border-amber-200', icon: FileText, label: 'Brouillon' },
  validee:   { cls: 'bg-blue-50 text-blue-700 border border-blue-200', icon: CheckCircle2, label: 'Validée' },
  payee:     { cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200', icon: Wallet, label: 'Payée' },
  annulee:   { cls: 'bg-red-50 text-danger border border-red-200', icon: Ban, label: 'Annulée' },
};

function StatutTag({ statut }: { statut: string }) {
  const key = (statut || '').toLowerCase();
  const s = STATUT_STYLE[key];
  if (!s) {
    return <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold bg-ink-100 text-ink-600">{statut || '—'}</span>;
  }
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>
      <Icon className="h-3 w-3" />
      {s.label}
    </span>
  );
}

function IconBtn({
  children, title, onClick, tone,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  tone?: 'success' | 'danger';
}) {
  const hover =
    tone === 'success' ? 'hover:text-success hover:bg-emerald-50'
      : tone === 'danger' ? 'hover:text-danger hover:bg-red-50'
        : 'hover:text-ink-900 hover:bg-ink-100';
  return (
    <button type="button" onClick={onClick} title={title}
      className={`h-8 w-8 rounded-md flex items-center justify-center text-ink-500 transition-colors ${hover}`}>
      {children}
    </button>
  );
}

function FieldBox({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`flex flex-col gap-1 ${full ? 'w-full' : ''}`}>
      <span className="label-micro">{label}</span>
      {children}
    </div>
  );
}

function Info({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`rounded-md border border-ink-200 bg-white px-3 py-2 ${full ? 'col-span-full' : ''}`}>
      <div className="label-micro mb-0.5">{label}</div>
      <div className="text-sm text-ink-900 break-words">{children}</div>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm text-ink-700 px-3">
      <span>{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

function ModalShell({
  title, children, onClose, wide, headerAction,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
  headerAction?: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up`}>
        <div className="sticky top-0 z-10 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl text-ink-900">{title}</h2>
          <div className="flex items-center gap-2">
            {headerAction}
            <button onClick={onClose}
              className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 transition-colors"
              aria-label="Fermer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        {children}
      </div>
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