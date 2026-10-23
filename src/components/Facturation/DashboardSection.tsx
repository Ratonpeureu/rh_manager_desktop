import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer, ComposedChart, Area, Line,
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  PieChart, Pie, Cell, BarChart, Bar, Sector,
} from 'recharts';
import {
  ReceiptText, Coins, Wallet, AlertCircle, TrendingUp,
  PieChart as PieIcon, Users, CalendarRange, Loader2,
  Phone, Mail, MapPin, Hash, BadgeCheck, BadgeX, Search,
  ChevronRight, Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  facturationReportingGlobal,
  facturationReportingJournalier,
  facturationReportingTiers,
  facturationTiersList,
  Tiers,
} from '@/lib/api_routes/facturation_api';

/* ── Helpers locaux (affichage uniquement) ──────────────────────────── */
function fcfa(n: number | undefined | null): string {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return new Intl.NumberFormat('fr-FR').format(Math.round(Number(n))) + ' F';
}
function fcfaCompact(n: number): string {
  const v = Math.round(Number(n) || 0);
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)} M`;
  if (Math.abs(v) >= 1_000) return `${Math.round(v / 1_000)} k`;
  return String(v);
}
function jourCourt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}
function moisCourt(ym: string): string {
  const [y, m] = (ym || '').split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
}

/* Photo par défaut selon le type de tiers — affichage uniquement. */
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

/* Palette alignée sur le reste de la page */
const C = {
  accent: '#F5C518',
  blue: '#2563EB',
  emerald: '#059669',
  amber: '#F59E0B',
  red: '#DC2626',
  ink: '#0F0E0A',
  grid: '#E7E5E0',
};
const STATUT_COLOR: Record<string, string> = {
  brouillon: C.amber, validee: C.blue, payee: C.emerald, annulee: C.red,
};

/* Tooltip custom (FCFA) */
function MoneyTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-ink-200 bg-white px-3 py-2 shadow-raise text-xs">
      <div className="font-semibold text-ink-900 mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-600">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="font-mono font-semibold text-ink-900">
            {p.dataKey === 'nb_factures' || p.dataKey === 'nb' ? p.value : fcfa(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

type Global = Awaited<ReturnType<typeof facturationReportingGlobal>>;
type Daily = Awaited<ReturnType<typeof facturationReportingJournalier>>;
type TiersReport = Awaited<ReturnType<typeof facturationReportingTiers>>;

/* ════════════════════════════════════════════════════════════════════
   SECTION DASHBOARD
   ════════════════════════════════════════════════════════════════════ */
export function DashboardSection() {
  const [global, setGlobal] = useState<Global | null>(null);
  const [daily, setDaily] = useState<Daily>([]);
  const [tiers, setTiers] = useState<Tiers[]>([]);
  const [nbJours, setNbJours] = useState<number>(30);
  const [loading, setLoading] = useState(true);

  const [selectedTiers, setSelectedTiers] = useState<string>('');
  const [tiersReport, setTiersReport] = useState<TiersReport | null>(null);
  const [loadingTiers, setLoadingTiers] = useState(false);
  const [search, setSearch] = useState('');

  // Chargement initial
  useEffect(() => {
    (async () => {
      const [g, d, ts] = await Promise.allSettled([
        facturationReportingGlobal(),
        facturationReportingJournalier(30),
        facturationTiersList(),
      ]);
      if (g.status === 'fulfilled') setGlobal(g.value); else toast.error('Erreur reporting global');
      if (d.status === 'fulfilled' && Array.isArray(d.value)) setDaily(d.value);
      if (ts.status === 'fulfilled' && Array.isArray(ts.value)) setTiers(ts.value);
      setLoading(false);
    })();
  }, []);

  // Rechargement de la série journalière quand la plage change
  useEffect(() => {
    if (loading) return;
    facturationReportingJournalier(nbJours)
      .then((d) => setDaily(Array.isArray(d) ? d : []))
      .catch(() => toast.error('Erreur série journalière'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nbJours]);

  // Rapport par tiers
  useEffect(() => {
    if (!selectedTiers) { setTiersReport(null); return; }
    setLoadingTiers(true);
    facturationReportingTiers(selectedTiers)
      .then((r) => setTiersReport(r))
      .catch(() => { toast.error('Erreur reporting tiers'); setTiersReport(null); })
      .finally(() => setLoadingTiers(false));
  }, [selectedTiers]);

  const statutData = useMemo(() => {
    if (!global) return [];
    return [
      { key: 'brouillon', name: 'Brouillons', value: global.statuts.brouillon },
      { key: 'validee', name: 'Validées', value: global.statuts.validee },
      { key: 'payee', name: 'Payées', value: global.statuts.payee },
      { key: 'annulee', name: 'Annulées', value: global.statuts.annulee },
    ].filter((d) => d.value > 0);
  }, [global]);

  const topTiers = useMemo(() => {
    if (!global) return [];
    return global.top_tiers.slice(0, 7).map((t) => ({
      nom: t.nom || t.tiers_id, total: t.total_facture, nb: t.nb_factures,
    }));
  }, [global]);

  const dailyData = useMemo(
    () => daily.map((d) => ({ ...d, jour: jourCourt(d.date) })),
    [daily],
  );

  const moisData = useMemo(
    () => (tiersReport?.par_mois ?? []).map((m) => ({ ...m, mois_label: moisCourt(m.mois) })),
    [tiersReport],
  );

  const selectedTiersObj = useMemo(
    () => tiers.find((t) => t.id === selectedTiers) || null,
    [tiers, selectedTiers],
  );

  const filteredTiers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tiers;
    return tiers.filter((t) =>
      [t.nom, t.raison_sociale, t.ninea, t.telephone, t.email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [tiers, search]);

  if (loading) {
    return (
      <div className="panel flex items-center justify-center gap-2 py-20 text-ink-500">
        <Loader2 className="h-5 w-5 animate-spin" /> Chargement du tableau de bord…
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ═══ KPI ═══ */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Total facturé TTC" value={fcfa(global?.totaux.total_ttc)} icon={ReceiptText} grad="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)" />
        <KpiCard label="TVA collectée" value={fcfa(global?.totaux.total_tva_collectee)} icon={Coins} grad="linear-gradient(135deg, #93C5FD 0%, #2563EB 100%)" />
        <KpiCard label="Encaissé" value={fcfa(global?.totaux.total_encaisse)} icon={Wallet} grad="linear-gradient(135deg, #6EE7B7 0%, #059669 100%)" />
        <KpiCard label="Reste à encaisser" value={fcfa(global?.totaux.reste_a_encaisser)} icon={AlertCircle} grad="linear-gradient(135deg, #FCA5A5 0%, #DC2626 100%)" tone="danger" />
      </section>

      {/* ═══ ÉVOLUTION + RÉPARTITION ═══ */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Courbe d'évolution */}
        <div className="panel p-5 lg:col-span-2 animate-slide-up">
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <PanelTitle icon={TrendingUp} kicker="Chiffre d'affaires" title="Évolution du CA & des factures" grad="linear-gradient(135deg, #93C5FD 0%, #2563EB 100%)" />
            <div className="inline-flex rounded-md border border-ink-200 overflow-hidden">
              {[30, 60, 90].map((n) => (
                <button
                  key={n}
                  onClick={() => setNbJours(n)}
                  className={`px-3 h-9 text-xs font-semibold transition-colors ${
                    nbJours === n ? 'bg-accent-100 text-ink-900' : 'bg-white text-ink-500 hover:bg-ink-50'
                  }`}
                >
                  {n} j
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dailyData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="caFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.accent} stopOpacity={0.5} />
                    <stop offset="100%" stopColor={C.accent} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
                <XAxis dataKey="jour" tick={{ fontSize: 11, fill: '#78716C' }} interval="preserveStartEnd" tickLine={false} axisLine={{ stroke: C.grid }} />
                <YAxis yAxisId="left" tickFormatter={fcfaCompact} tick={{ fontSize: 11, fill: '#78716C' }} tickLine={false} axisLine={false} width={50} />
                <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: '#78716C' }} tickLine={false} axisLine={false} width={28} />
                <RTooltip content={<MoneyTooltip />} />
                <Area yAxisId="left" type="monotone" dataKey="total_ttc" name="CA (TTC)" stroke={C.accent} strokeWidth={2.5} fill="url(#caFill)" animationDuration={800} />
                <Line yAxisId="right" type="monotone" dataKey="nb_factures" name="Factures" stroke={C.blue} strokeWidth={2} dot={false} animationDuration={800} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut statuts — redesign */}
        <div className="panel p-5 animate-slide-up">
          <PanelTitle icon={PieIcon} kicker="Portefeuille" title="Répartition par statut" grad="linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)" />
          <StatutDonut data={statutData} totalLabel="Factures" totalCount={global?.statuts.total ?? 0} />
        </div>
      </section>

      {/* ═══ TOP CLIENTS ═══ */}
      <section className="panel p-5 animate-slide-up">
        <PanelTitle icon={Users} kicker="Clients" title="Top clients (CA facturé)" grad="linear-gradient(135deg, #6EE7B7 0%, #059669 100%)" />
        <div className="h-80 mt-4">
          {topTiers.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-ink-400">Aucun client facturé.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTiers} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.grid} horizontal={false} />
                <XAxis type="number" tickFormatter={fcfaCompact} tick={{ fontSize: 11, fill: '#78716C' }} tickLine={false} axisLine={{ stroke: C.grid }} />
                <YAxis type="category" dataKey="nom" width={140} tick={{ fontSize: 12, fill: '#44403C' }} tickLine={false} axisLine={false} />
                <RTooltip content={<MoneyTooltip />} cursor={{ fill: 'rgba(245,197,24,0.08)' }} />
                <Bar dataKey="total" name="CA facturé" radius={[0, 6, 6, 0]} fill={C.accent} barSize={20} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* ═══ FICHE CLIENT — liste + profil latéral ═══ */}
      <section className="animate-slide-up">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Liste des clients */}
          <div className="panel p-4 lg:col-span-1">
            <PanelTitle icon={Users} kicker="Annuaire" title="Clients & fournisseurs" grad="linear-gradient(135deg, #C4B5FD 0%, #7C3AED 100%)" />
            <div className="relative mt-4 mb-3">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un tiers…"
                className="w-full h-9 rounded-md border border-ink-200 bg-white pl-8 pr-2.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-300 focus:border-accent-400"
              />
            </div>
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredTiers.length === 0 ? (
                <p className="text-sm text-ink-400 py-8 text-center">Aucun tiers trouvé.</p>
              ) : (
                filteredTiers.map((t) => {
                  const active = t.id === selectedTiers;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTiers(t.id)}
                      className={`w-full flex items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-all ${
                        active
                          ? 'border-accent-400 bg-accent-50 shadow-flat'
                          : 'border-ink-200 bg-white hover:border-ink-300 hover:bg-ink-50'
                      }`}
                    >
                      <img
                        src={tiersPhotoSrc(t)}
                        alt=""
                        className="h-9 w-9 rounded-md object-cover border border-ink-200 shrink-0"
                        loading="lazy"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-ink-900 truncate text-sm">{t.nom || t.raison_sociale || t.id}</div>
                        <div className="label-micro truncate">{t.type_tiers || '—'}</div>
                      </div>
                      <ChevronRight className={`h-4 w-4 shrink-0 transition-colors ${active ? 'text-accent-600' : 'text-ink-300'}`} />
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Profil latéral */}
          <div className="lg:col-span-2">
            <div className="lg:sticky lg:top-4">
              <AnimatePresence mode="wait">
                {!selectedTiersObj ? (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="panel flex flex-col items-center justify-center gap-3 py-24 text-ink-400"
                  >
                    <Building2 className="h-10 w-10 text-ink-300" />
                    <p className="text-sm">Sélectionne un tiers pour afficher sa fiche détaillée.</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={selectedTiersObj.id}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                  >
                    {/* En-tête profil */}
                    <div
                      className="relative panel overflow-hidden"
                      style={{ background: 'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 60%, #FFFDF2 100%)' }}
                    >
                      <div
                        className="absolute -top-16 -right-16 h-48 w-48 rounded-full pointer-events-none"
                        style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
                      />
                      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />
                      <div className="relative flex items-center gap-4 p-5">
                        <img
                          src={tiersPhotoSrc(selectedTiersObj)}
                          alt=""
                          className="h-16 w-16 rounded-lg object-cover border border-ink-200 shadow-raise shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="label-micro mb-1 capitalize">{selectedTiersObj.type_tiers || 'Tiers'}</div>
                          <h3 className="font-display text-2xl text-ink-900 leading-tight truncate">
                            {selectedTiersObj.nom || selectedTiersObj.raison_sociale || selectedTiersObj.id}
                          </h3>
                          <div className="mt-1.5">
                            {selectedTiersObj.actif ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold">
                                <BadgeCheck className="h-3.5 w-3.5" /> Actif
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-100 text-ink-600 border border-ink-200 px-2.5 py-0.5 text-xs font-semibold">
                                <BadgeX className="h-3.5 w-3.5" /> Inactif
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Coordonnées */}
                    <div className="panel p-5">
                      <div className="label-micro mb-3">Informations</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <ProfileRow icon={Building2} label="Raison sociale" value={selectedTiersObj.raison_sociale || '—'} />
                        <ProfileRow icon={Hash} label="NINEA / RCCM" value={selectedTiersObj.ninea || '—'} mono />
                        <ProfileRow icon={Phone} label="Téléphone" value={selectedTiersObj.telephone || '—'} />
                        <ProfileRow icon={Mail} label="Email" value={selectedTiersObj.email || '—'} />
                        <ProfileRow icon={MapPin} label="Adresse" value={selectedTiersObj.adresse || '—'} full />
                        <ProfileRow icon={Hash} label="Compte tiers" value={selectedTiersObj.compte_tiers || '—'} mono />
                      </div>
                    </div>

                    {/* Stats + historique */}
                    <div className="panel p-5">
                      <PanelTitle icon={CalendarRange} kicker="Détail tiers" title="Historique & encours" grad="linear-gradient(135deg, #C4B5FD 0%, #7C3AED 100%)" />
                      {loadingTiers ? (
                        <div className="flex items-center justify-center gap-2 py-16 text-ink-500">
                          <Loader2 className="h-5 w-5 animate-spin" /> Chargement…
                        </div>
                      ) : tiersReport ? (
                        <>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
                            <MiniStat label="Total facturé" value={fcfa(tiersReport.total_facture_ttc)} color="text-ink-900" />
                            <MiniStat label="Payé" value={fcfa(tiersReport.total_paye_ttc)} color="text-emerald-700" />
                            <MiniStat label="Avoirs" value={fcfa(tiersReport.total_avoir_ttc)} color="text-danger" />
                            <MiniStat label="Solde dû" value={fcfa(tiersReport.solde_du)} color="text-amber-700" />
                          </div>
                          <div className="flex items-center gap-2 mb-3 flex-wrap">
                            <span className="inline-flex items-center rounded-md bg-ink-50 border border-ink-200 px-2.5 py-1 text-xs font-semibold text-ink-700">
                              {tiersReport.nb_factures} facture(s)
                            </span>
                            <span className="inline-flex items-center rounded-md bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-semibold text-danger">
                              {tiersReport.nb_avoirs} avoir(s)
                            </span>
                          </div>
                          <div className="h-72">
                            {moisData.length === 0 ? (
                              <div className="h-full flex items-center justify-center text-sm text-ink-400">Aucune facture pour ce tiers.</div>
                            ) : (
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={moisData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke={C.grid} vertical={false} />
                                  <XAxis dataKey="mois_label" tick={{ fontSize: 11, fill: '#78716C' }} tickLine={false} axisLine={{ stroke: C.grid }} />
                                  <YAxis tickFormatter={fcfaCompact} tick={{ fontSize: 11, fill: '#78716C' }} tickLine={false} axisLine={false} width={50} />
                                  <RTooltip content={<MoneyTooltip />} cursor={{ fill: 'rgba(245,197,24,0.08)' }} />
                                  <Bar dataKey="total_ttc" name="Facturé" radius={[6, 6, 0, 0]} fill={C.blue} barSize={22} animationDuration={700} />
                                  <Bar dataKey="paye" name="Payé" radius={[6, 6, 0, 0]} fill={C.emerald} barSize={22} animationDuration={700} />
                                </BarChart>
                              </ResponsiveContainer>
                            )}
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-ink-400 py-10 text-center">Aucune donnée.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {global?.derniere_mise_a_jour && (
        <p className="text-[11px] text-ink-400 text-right">
          Dernière mise à jour : {new Date(global.derniere_mise_a_jour).toLocaleString('fr-FR')}
        </p>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   DONUT REDESIGN — secteur actif animé + total au centre + légende riche
   ════════════════════════════════════════════════════════════════════ */
function StatutDonut({
  data, totalLabel, totalCount,
}: {
  data: { key: string; name: string; value: number }[];
  totalLabel: string;
  totalCount: number;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const sum = useMemo(() => data.reduce((acc, d) => acc + d.value, 0), [data]);

  if (data.length === 0) {
    return <div className="h-72 flex items-center justify-center text-sm text-ink-400">Aucune donnée.</div>;
  }

  const renderActive = (props: any) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
    return (
      <g>
        <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 8} startAngle={startAngle} endAngle={endAngle} fill={fill} />
        <Sector cx={cx} cy={cy} innerRadius={outerRadius + 11} outerRadius={outerRadius + 14} startAngle={startAngle} endAngle={endAngle} fill={fill} opacity={0.35} />
      </g>
    );
  };

  const active = data[activeIndex] ?? data[0];
  const activePct = sum > 0 ? Math.round((active.value / sum) * 100) : 0;

  return (
    <div className="mt-2">
      <div className="relative h-60">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={62}
              outerRadius={92}
              paddingAngle={3}
              stroke="none"
              activeIndex={activeIndex}
              activeShape={renderActive}
              onMouseEnter={(_, i) => setActiveIndex(i)}
              animationDuration={700}
            >
              {data.map((d) => <Cell key={d.key} fill={STATUT_COLOR[d.key] ?? C.ink} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {/* Label central */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <motion.div
            key={active.key}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="text-center"
          >
            <div className="font-display text-3xl leading-none" style={{ color: STATUT_COLOR[active.key] ?? C.ink }}>
              {activePct}%
            </div>
            <div className="label-micro mt-1">{active.name}</div>
            <div className="font-mono text-xs text-ink-500 mt-0.5">{active.value} / {totalCount || sum}</div>
          </motion.div>
        </div>
      </div>

      {/* Légende riche cliquable */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {data.map((d, i) => {
          const pct = sum > 0 ? Math.round((d.value / sum) * 100) : 0;
          const isActive = i === activeIndex;
          return (
            <button
              key={d.key}
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => setActiveIndex(i)}
              className={`flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-all ${
                isActive ? 'border-ink-300 bg-ink-50 shadow-flat' : 'border-ink-200 bg-white hover:bg-ink-50'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: STATUT_COLOR[d.key] ?? C.ink }} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-ink-700 truncate">{d.name}</div>
                <div className="font-mono text-[11px] text-ink-500">{d.value} · {pct}%</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Sous-composants UI (même DA) ──────────────────────────────────── */
function KpiCard({
  label, value, icon: Icon, grad, tone,
}: { label: string; value: string; icon: any; grad: string; tone?: 'danger' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="panel p-4 flex items-center gap-3 panel-hover"
    >
      <div className="h-11 w-11 rounded-md flex items-center justify-center shadow-raise shrink-0" style={{ background: grad }}>
        <Icon className="h-5 w-5 text-white" strokeWidth={2.4} />
      </div>
      <div className="min-w-0">
        <div className="label-micro">{label}</div>
        <div className={`font-display text-2xl leading-tight truncate ${tone === 'danger' ? 'text-danger' : 'text-ink-900'}`}>{value}</div>
      </div>
    </motion.div>
  );
}

function PanelTitle({ icon: Icon, kicker, title, grad }: { icon: any; kicker: string; title: string; grad: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise shrink-0" style={{ background: grad }}>
        <Icon className="h-4 w-4" strokeWidth={2.6} />
      </div>
      <div>
        <div className="label-micro">{kicker}</div>
        <div className="font-display text-lg text-ink-900 leading-tight">{title}</div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-md border border-ink-200 bg-white px-3 py-2.5">
      <div className="label-micro mb-0.5">{label}</div>
      <div className={`font-mono font-bold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}

function ProfileRow({
  icon: Icon, label, value, mono, full,
}: { icon: any; label: string; value: string; mono?: boolean; full?: boolean }) {
  return (
    <div className={`flex items-start gap-2.5 rounded-md border border-ink-200 bg-white px-3 py-2.5 ${full ? 'sm:col-span-2' : ''}`}>
      <Icon className="h-4 w-4 text-ink-400 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <div className="label-micro mb-0.5">{label}</div>
        <div className={`text-sm text-ink-900 break-words ${mono ? 'font-mono' : ''}`}>{value}</div>
      </div>
    </div>
  );
}