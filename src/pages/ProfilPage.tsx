import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  // Profil
  Building2, Sparkles, Mail, Phone, Globe, MapPin,
  Calendar, Calendar as CalendarIcon,
  CreditCard, Users, Activity, Zap, FileSpreadsheet, Bell, CalendarDays,
  FileText, Download, LifeBuoy, MessageSquare, Send, AlertTriangle, Trash2,
  X, Clock, CheckCircle2, XCircle, Loader2, Inbox, ShieldAlert, History,
  ChevronRight, ArrowRight, Database, ReceiptText, BadgeCheck, Wallet,
  // Paramètres
  Upload, Search, User, Settings, Coffee, FileUp, Wifi, Shield, Plus,
} from 'lucide-react';

import {
  entrepriseGetProfile,
  entrepriseGetHistoriqueDemandes,
  entrepriseDemanderResiliation,
  entrepriseDemanderSuppressionDonnees,
  entrepriseExportDonnees,
  entrepriseDownloadExport,
  entrepriseCreerTicketSupport,
  entrepriseGetTicketsSupport,

} from '@/lib/api_routes/profil_ent_api';
import {
  authUpdateProfile,
} from '@/lib/api_routes/params_api'
import {
  paramsScheduleInfo,
  paramsLoadSchedule,
  paramsSearchSchedule,
} from '@/lib/api_routes/planning_badge_api'
import {
  authGetProfile
} from '@/lib/api'
import { Button } from '@/components/ui/Button';
import { Field, Textarea } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { LoadingBlock } from '@/components/ui/Spinner';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const MapComponent = lazy(() => import('@/components/register_map'));

/* ════════════════════════════════════════════════════════════════════════
   TYPES — PROFIL
   ════════════════════════════════════════════════════════════════════════ */

type ProfileData = {
  entreprise: {
    id: string;
    nom: string;
    secteur?: string | null;
    email_contact?: string | null;
    telephone?: string | null;
    adresse?: string | null;
    site_web?: string | null;
    created_at: string;
    logo?: string | null;
  };
  abonnement: any | null;
  statistiques: {
    nb_employes_actifs: number;
    nb_employes_total: number;
  };
  automatisations: {
    badge_config: { actif: boolean; updated_at?: string; updated_by?: string };
    planning_charge: { actif: boolean; dernier_chargement?: string };
    regles_paie: { actif: boolean; nb_regles: number };
    planifications_paie: { actif: boolean; planifications: Array<{ type_tache: string; jour_du_mois?: number; heure_execution?: string }> };
    notifications: { non_lues: number };
    calendrier_events: { total_events: number };
    bulletins_paie: { total_bulletins: number };
  };
  paiements_recents: Array<{
    id: string;
    montant_fcfa: number;
    mois_couverts: number;
    statut: string;
    created_at: string;
  }>;
  demandes_en_cours: {
    resiliations: Array<{ id: string; raison: string; statut: string; date_demande: string }>;
    suppressions: Array<{ id: string; type_demande: string; statut: string; date_demande: string }>;
    tickets_support: Array<{ id: string; sujet: string; categorie: string; statut: string; priorite: string; date_creation: string }>;
  };
};

type Resiliation = {
  id: string; raison: string; details?: string | null; statut: string;
  note_admin?: string | null; date_demande: string;
  date_traitement?: string | null; date_resiliation_effective?: string | null;
};

type Suppression = {
  id: string; type_demande: 'suppression' | 'export'; raison: string;
  details?: string | null; statut: string; note_admin?: string | null;
  export_url?: string | null; export_expires_at?: string | null;
  date_demande: string; date_traitement?: string | null;
};

type Support = {
  id: string; sujet: string; message: string; categorie: string;
  statut: string; priorite: string; reponse?: string | null;
  reponse_par?: string | null; date_creation: string;
  date_reponse?: string | null; date_fermeture?: string | null;
};

type Historique = {
  resiliations: Resiliation[];
  suppressions: Suppression[];
  supports: Support[];
};

/* ════════════════════════════════════════════════════════════════════════
   TYPES — PARAMÈTRES
   ════════════════════════════════════════════════════════════════════════ */

type Profile = {
  nom?: string;
  secteur?: string;
  telephone?: string;
  adresse?: string;
  site_web?: string;
  description?: string;
  siege_lat?: number | null;
  siege_lon?: number | null;
};

type ScheduleInfo = {
  file_name?: string | null;
  uploaded_at?: string | null;
  employees_loaded?: number;
  recognized?: number;
  unknown?: number;
};

type WeekRow = {
  jour: string;
  debut?: string | null;
  fin?: string | null;
  pause?: string | null;
};

type SearchResult = {
  matricule: string;
  nom?: string;
  prenom?: string;
  poste?: string;
  semaine: WeekRow[];
};



const JOURS_ORDRE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOURS_COURTS: Record<string, string> = {
  lundi: 'LUN', mardi: 'MAR', mercredi: 'MER', jeudi: 'JEU',
  vendredi: 'VEN', samedi: 'SAM', dimanche: 'DIM',
};

/* ════════════════════════════════════════════════════════════════════════
   HELPERS PROFIL
   ════════════════════════════════════════════════════════════════════════ */

function fmtDate(s?: string | null) {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleDateString(appLocale(), {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch { return '—'; }
}

function fmtDateTime(s?: string | null) {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleString(appLocale(), {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return '—'; }
}

function fmtFcfa(n: number) {
  return new Intl.NumberFormat(appLocale()).format(n) + ' FCFA';
}

const STATUT_META: Record<string, { label: string; bg: string; text: string; border: string; Icon: any }> = {
  en_attente: { label: tt("En attente"), bg: '#FEF3C7', text: '#92400E', border: '#FCD34D', Icon: Clock },
  en_cours:   { label: tt("En cours"),   bg: '#DBEAFE', text: '#1E40AF', border: '#93C5FD', Icon: Loader2 },
  traite:     { label: tt("Traité"),     bg: '#D1FAE5', text: '#065F46', border: '#6EE7B7', Icon: CheckCircle2 },
  refuse:     { label: tt("Refusé"),     bg: '#FEE2E2', text: '#991B1B', border: '#FCA5A5', Icon: XCircle },
  ouvert:     { label: tt("Ouvert"),     bg: '#FEF3C7', text: '#92400E', border: '#FCD34D', Icon: Inbox },
  resolu:     { label: tt("Résolu"),     bg: '#D1FAE5', text: '#065F46', border: '#6EE7B7', Icon: CheckCircle2 },
  ferme:      { label: tt("Fermé"),      bg: '#E5E7EB', text: '#374151', border: '#D1D5DB', Icon: XCircle },
};

const PRIORITE_META: Record<string, { label: string; color: string }> = {
  basse:     { label: tt("Basse"),     color: '#64748B' },
  normale:   { label: tt("Normale"),   color: '#F5C518' },
  haute:     { label: tt("Haute"),     color: '#F97316' },
  critique:  { label: tt("Critique"),  color: '#DC2626' },
};

function StatutPill({ statut }: { statut: string }) {
  const m = STATUT_META[statut] || STATUT_META.en_attente;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border"
      style={{ background: m.bg, color: m.text, borderColor: m.border }}
    >
      <m.Icon className="w-3 h-3" />
      {m.label}
    </span>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE PRINCIPALE — 2 onglets (Profil / Paramètres)
   ════════════════════════════════════════════════════════════════════════ */

type Tab = 'profil' | 'parametres';

export default function ProfilPageParams() {
  const [tab, setTab] = useState<Tab>('profil');

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ TABS ═══════ */}
      <div className="panel p-2 flex flex-wrap gap-1 animate-slide-up">
        <TabBtn active={tab === 'profil'}     onClick={() => setTab('profil')}     icon={User}     label={tt("Profil")} />
        <TabBtn active={tab === 'parametres'} onClick={() => setTab('parametres')} icon={Settings} label={tt("Paramètres")} />
      </div>

      {tab === 'profil'     && <ProfilSection />}
      {tab === 'parametres' && <ParametresSection />}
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
   1) PROFIL
   ════════════════════════════════════════════════════════════════════════ */
function ProfilSection() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ProfileData | null>(null);
  const [historique, setHistorique] = useState<Historique | null>(null);
  const [tickets, setTickets] = useState<Support[]>([]);
  const [showResilier, setShowResilier] = useState(false);
  const [showSupprimer, setShowSupprimer] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function loadAll() {
    try {
      const [p, h, t] = await Promise.all([
        entrepriseGetProfile(),
        entrepriseGetHistoriqueDemandes(),
        entrepriseGetTicketsSupport().catch(() => []),
      ]);
      console.log('[ProfilSection] profile:', p);
      setData(p);
      setHistorique(h);
      setTickets(Array.isArray(t) ? t : (t as any)?.tickets || (t as any)?.data || []);
    } catch (e: any) {
      toast.error(e?.message || tt("Erreur de chargement du profil"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAll(); }, []);

  const autoCount = useMemo(() => {
    const a = data?.automatisations;
    if (!a) return 0;
    let n = 0;
    if (a.badge_config?.actif) n++;
    if (a.planning_charge?.actif) n++;
    if (a.regles_paie?.actif) n++;
    if (a.planifications_paie?.actif) n++;
    return n;
  }, [data]);

  async function handleExportImmediat() {
    setExporting(true);
    try {
      const res: any = await entrepriseExportDonnees();
      const token =
        res?.download_token ||
        res?.token ||
        (typeof res?.export_url === 'string' ? res.export_url.split('/').pop() : null);

      if (!token) {
        toast.success(tt("Export demandé — vous recevrez un lien sous peu"));
        await loadAll();
        return;
      }

      const blob: Blob = await entrepriseDownloadExport(token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export_${data?.entreprise?.id || 'entreprise'}_${Date.now()}.encrypted`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(tt("Export téléchargé"));
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de l'export"));
    } finally {
      setExporting(false);
    }
  }

  if (loading) return <LoadingBlock />;

  // ── Garde-fous : si la structure n'est pas conforme, on affiche un état vide propre
  if (!data || !data.entreprise) {
    return (
      <div className="panel p-8 text-center">
        <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-3" />
        <h3 className="font-display text-xl text-ink-900 mb-1">{tt("Profil indisponible")}</h3>
        <p className="text-sm text-ink-500 mb-4">{tt("Impossible de charger les informations de l'entreprise. Veuillez vous reconnecter ou réessayer.")}</p>
        <button onClick={loadAll} className="btn-accent inline-flex">
          <Activity className="w-3.5 h-3.5" />{" "}{tt("Réessayer")}</button>
      </div>
    );
  }

  // ── Destructuration avec valeurs par défaut
  const entreprise = data.entreprise;
  const abonnement = data.abonnement ?? null;
  const statistiques = data.statistiques ?? { nb_employes_actifs: 0, nb_employes_total: 0 };
  const automatisations = data.automatisations ?? ({} as ProfileData['automatisations']);
  const paiements_recents = data.paiements_recents ?? [];
  const demandes_en_cours = data.demandes_en_cours ?? {
    resiliations: [],
    suppressions: [],
    tickets_support: [],
  };

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HERO ═══════ */}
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
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-end md:justify-between gap-5">
          <div className="flex items-center gap-5 min-w-0">
            <div
              className="h-20 w-20 shrink-0 rounded-lg flex items-center justify-center shadow-raise overflow-hidden bg-white"
              style={{ border: '2px solid #F5C518' }}
            >
              {entreprise?.logo ? (
                <img src={entreprise.logo} alt={entreprise.nom || ''} className="w-full h-full object-cover" />
              ) : (
                <span className="font-display text-3xl text-ink-900">
                  {(entreprise?.nom?.[0] || '?').toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="label-micro mb-2 flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-accent-600" />{tt("Profil · Espace administration")}</div>
              <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight truncate">
                <em className="not-italic relative inline-block">
                  <span className="relative z-10 text-gradient-y">{entreprise?.nom || '—'}</span>
                  <span
                    className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                    style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
                  />
                </em>
              </h1>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                {entreprise?.secteur && <span className="tag-accent">{entreprise.secteur}</span>}
                {entreprise?.created_at && (
                  <span className="tag font-mono">
                    <CalendarIcon className="w-3 h-3" /> depuis {fmtDate(entreprise.created_at)}
                  </span>
                )}
                <span className="tag">
                  <Users className="w-3 h-3" />{" "}{tt("{{nb_employes_actifs}} actifs / {{nb_employes_total}}", { nb_employes_actifs: statistiques.nb_employes_actifs, nb_employes_total: statistiques.nb_employes_total })}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link to="/app/parametres">
              <Button variant="outline">
                <Building2 className="h-3.5 w-3.5" />{" "}{tt("Modifier")}</Button>
            </Link>
            <Link to="/app/abonnement">
              <Button variant="accent">
                <CreditCard className="h-3.5 w-3.5" />{" "}{tt("Abonnement")}</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ═══════ SECTION 1 : IDENTITÉ ═══════ */}
      <SectionProfil step="1" eyebrow={tt("Identité")} title={tt("Informations entreprise")} icon={Building2}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <InfoRow icon={Mail}   label={tt("Email de contact")} value={entreprise?.email_contact} />
          <InfoRow icon={Phone}  label={tt("Téléphone")}        value={entreprise?.telephone} />
          <InfoRow icon={Globe}  label={tt("Site web")}         value={entreprise?.site_web} link />
          <InfoRow icon={MapPin} label={tt("Adresse")}          value={entreprise?.adresse} />
        </div>

        <div className="mt-5 flex items-center justify-between p-3 rounded-md bg-ink-50 border border-ink-200">
          <div className="flex items-center gap-2 text-xs text-ink-500">
            <ShieldAlert className="w-3.5 h-3.5 text-accent-600" />{tt("Pour modifier ces informations, rendez-vous dans")}{" "}<strong className="text-ink-800 mx-1">{tt("Paramètres")}</strong>{tt(". La phrase secrète y sera requise.")}</div>
          <Link to="/app/parametres" className="text-xs font-semibold text-ink-800 hover:text-accent-700 inline-flex items-center gap-1">{tt("Ouvrir")}{" "}<ChevronRight className="w-3 h-3" />
          </Link>
        </div>
      </SectionProfil>

      {/* ═══════ SECTION 2 : ABONNEMENT + PAIEMENTS ═══════ */}
      <SectionProfil step="2" eyebrow={tt("Facturation")} title={tt("Abonnement & paiements")} icon={CreditCard}>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* État abonnement */}
          <div className="lg:col-span-2">
            <div
              className="relative overflow-hidden rounded-lg p-5 h-full"
              style={{
                background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)',
                border: '1.5px solid #F5C518',
                boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px rgba(245,197,24,0.25)',
              }}
            >
              <div
                className="absolute -top-12 -end-12 h-32 w-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.3) 0%, transparent 70%)' }}
              />
              <div className="relative">
                <div className="flex items-center gap-2.5 mb-4">
                  <div
                    className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
                    style={{
                      background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                      boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                    }}
                  >
                    <BadgeCheck className="h-4 w-4 text-ink-900" strokeWidth={2.4} />
                  </div>
                  <div>
                    <div className="label-micro">{tt("État actuel")}</div>
                    <div className="font-display text-lg text-ink-900 leading-tight">{tt("Abonnement")}</div>
                  </div>
                </div>

                {abonnement ? (
                  <div className="space-y-2.5">
                    {abonnement.plan && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-ink-500">{tt("Formule")}</span>
                        <span className="font-semibold text-ink-900">{abonnement.plan}</span>
                      </div>
                    )}
                    {abonnement.statut && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-ink-500">{tt("Statut")}</span>
                        <StatutPill statut={abonnement.statut} />
                      </div>
                    )}
                    {abonnement.date_fin && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-ink-500">{tt("Prochaine échéance")}</span>
                        <span className="font-mono font-semibold text-ink-900 tabular-nums">{fmtDate(abonnement.date_fin)}</span>
                      </div>
                    )}
                    {typeof abonnement.jours_restants === 'number' && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-ink-500">{tt("Jours restants")}</span>
                        <span className="font-mono font-bold text-accent-700 tabular-nums">{abonnement.jours_restants} j</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm text-ink-500">{tt("Aucun abonnement actif.")}</div>
                )}

                <div className="mt-5">
                  <Link to="/app/abonnement">
                    <Button variant="primary" className="w-full">
                      <Wallet className="h-3.5 w-3.5" />{" "}{tt("Gérer l'abonnement")}</Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Paiements récents */}
          <div className="lg:col-span-3">
            <div className="panel overflow-hidden h-full">
              <div className="px-5 py-3 border-b-2 border-ink-200 bg-ink-100/70 flex items-center gap-2.5">
                <ReceiptText className="h-4 w-4 text-ink-700" />
                <div className="font-display text-base text-ink-900 leading-tight">{tt("5 derniers paiements")}</div>
                <span className="ms-auto tag">{paiements_recents.length}</span>
              </div>
              {paiements_recents.length === 0 ? (
                <div className="py-12 text-center">
                  <Wallet className="h-7 w-7 text-ink-400 mx-auto mb-2" />
                  <div className="text-sm font-semibold text-ink-700">{tt("Aucun paiement enregistré")}</div>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink-200 bg-ink-100/40">
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Date")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Montant")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Mois")}</th>
                      <th className="text-start px-4 py-2.5 label-micro">{tt("Statut")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paiements_recents.map((p, i) => (
                      <tr
                        key={p.id}
                        className="border-b border-ink-150 last:border-0 hover:bg-accent-50/60 transition-colors animate-fade-in"
                        style={{ animationDelay: `${i * 40}ms` }}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-ink-700 tabular-nums">{fmtDate(p.created_at)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-ink-900 tabular-nums">{fmtFcfa(p.montant_fcfa)}</td>
                        <td className="px-4 py-3 text-ink-700">{p.mois_couverts} mois</td>
                        <td className="px-4 py-3"><StatutPill statut={p.statut} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </SectionProfil>

      {/* ═══════ SECTION 3 : AUTOMATISATIONS ═══════ */}
      <SectionProfil
        step="3"
        eyebrow={tt("Configuration")}
        title={tt("Automatisations & activité")}
        icon={Zap}
        right={<span className="tag-accent">{tt("{{count}} active(s)", { count: autoCount })}</span>}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <AutoCard
            Icon={BadgeCheck}
            title={tt("Badge / Pointage")}
            active={automatisations?.badge_config?.actif}
            detail={automatisations?.badge_config?.updated_at ? `Maj le ${fmtDate(automatisations.badge_config.updated_at)}` : undefined}
          />
          <AutoCard
            Icon={FileSpreadsheet}
            title={tt("Planning chargé")}
            active={automatisations?.planning_charge?.actif}
            detail={automatisations?.planning_charge?.dernier_chargement ? `Chargé le ${fmtDate(automatisations.planning_charge.dernier_chargement)}` : 'Aucun planning récent'}
          />
          <AutoCard
            Icon={ReceiptText}
            title={tt("Règles de paie")}
            active={automatisations?.regles_paie?.actif}
            detail={`${automatisations?.regles_paie?.nb_regles ?? 0} règle${(automatisations?.regles_paie?.nb_regles ?? 0) > 1 ? 's' : ''}`}
          />
          <AutoCard
            Icon={Clock}
            title={tt("Planifications paie")}
            active={automatisations?.planifications_paie?.actif}
            detail={`${automatisations?.planifications_paie?.planifications?.length ?? 0} planifiée${(automatisations?.planifications_paie?.planifications?.length ?? 0) > 1 ? 's' : ''}`}
          />
          <CountCard Icon={Bell}         label={tt("Notifications non lues")} value={automatisations?.notifications?.non_lues ?? 0} />
          <CountCard Icon={CalendarDays} label={tt("Événements agenda")}      value={automatisations?.calendrier_events?.total_events ?? 0} />
          <CountCard Icon={FileText}     label={tt("Bulletins de paie")}      value={automatisations?.bulletins_paie?.total_bulletins ?? 0} />
          <CountCard Icon={Users}        label={tt("Employés actifs")}        value={statistiques.nb_employes_actifs} />
          <CountCard Icon={Activity}     label={tt("Employés total")}         value={statistiques.nb_employes_total} />
        </div>
      </SectionProfil>

      {/* ═══════ SECTION 4 : EXPORT DES DONNÉES ═══════ */}
      <SectionProfil step="4" eyebrow={tt("RGPD")} title={tt("Export de vos données")} icon={Download}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 panel p-5">
            <div className="flex items-start gap-3">
              <div
                className="h-10 w-10 shrink-0 rounded-md flex items-center justify-center shadow-raise"
                style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)' }}
              >
                <Database className="h-5 w-5 text-ink-900" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-xl text-ink-900">{tt("Archive chiffrée complète")}</h3>
                <p className="text-sm text-ink-600 mt-1">{tt("Téléchargez l'intégralité de vos données (employés, pointages, paie, calendrier, emails, documents…) dans une archive")}{" "}<strong>{tt("ZIP chiffrée")}</strong>{" "}{tt("avec votre clé d'entreprise.")}</p>
                <ul className="mt-3 space-y-1.5 text-xs text-ink-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-success" />{" "}{tt("Format JSON par catégorie")}</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-success" />{" "}{tt("Chiffrement Fernet propre à votre entreprise")}</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-success" />{" "}{tt("Lien valable 24h")}</li>
                </ul>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <Button variant="accent" loading={exporting} onClick={handleExportImmediat}>
                <Download className="h-3.5 w-3.5" />{" "}{tt("Exporter maintenant")}</Button>
            </div>
          </div>

          <div className="panel p-5">
            <div className="label-micro mb-2">{tt("Alternative")}</div>
            <h4 className="font-display text-lg text-ink-900 leading-tight">{tt("Demande RGPD officielle")}</h4>
            <p className="text-sm text-ink-600 mt-1">{tt("Si vous préférez passer par une demande tracée (équivalent RGPD), créez une demande d'export dans la zone sensible ci-dessous.")}</p>
            <button
              onClick={() => setShowSupprimer(true)}
              className="mt-4 btn-outline w-full"
            >{tt("Ouvrir une demande")}</button>
          </div>
        </div>
      </SectionProfil>

      {/* ═══════ SECTION 5 : SUPPORT ═══════ */}
      <SectionProfil
        step="5"
        eyebrow={tt("Assistance")}
        title={tt("Support & tickets")}
        icon={LifeBuoy}
        right={
          <button onClick={() => setShowTicket(true)} className="btn-accent h-8 px-3 text-xs">
            <MessageSquare className="w-3.5 h-3.5" />{" "}{tt("Nouveau ticket")}</button>
        }
      >
        {tickets.length === 0 ? (
          <div className="panel py-12 text-center">
            <Inbox className="h-7 w-7 text-ink-400 mx-auto mb-2" />
            <div className="font-display text-lg text-ink-900">{tt("Aucun ticket ouvert")}</div>
            <p className="text-xs text-ink-500 mt-1">{tt("Une question ? Un bug ? Notre équipe est à l'écoute.")}</p>
            <button onClick={() => setShowTicket(true)} className="mt-4 btn-accent inline-flex">
              <MessageSquare className="w-3.5 h-3.5" />{" "}{tt("Contacter le support")}</button>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.map((t, i) => (
              <TicketCard key={t.id} t={t} delay={i * 40} />
            ))}
          </div>
        )}
      </SectionProfil>

      {/* ═══════ SECTION 6 : HISTORIQUE DES DEMANDES ═══════ */}
      {historique && (
        <SectionProfil step="6" eyebrow={tt("Traçabilité")} title={tt("Historique des demandes")} icon={History}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <HistoCol
              title={tt("Résiliations")}
              empty="Aucune demande de résiliation"
              items={(historique.resiliations || []).map((r) => ({
                id: r.id,
                title: r.raison || tt("Demande de résiliation"),
                meta: fmtDate(r.date_demande),
                statut: r.statut,
                note: r.note_admin,
              }))}
            />
            <HistoCol
              title={tt("Suppressions / Exports")}
              empty="Aucune demande"
              items={(historique.suppressions || []).map((s) => ({
                id: s.id,
                title: `${s.type_demande === 'export' ? 'Export' : 'Suppression'} — ${s.raison || '—'}`,
                meta: fmtDate(s.date_demande),
                statut: s.statut,
                note: s.note_admin,
                extra:
                  s.type_demande === 'export' && s.export_url && s.statut === 'traite'
                    ? { label: tt("Télécharger l'export"), url: s.export_url, expires: s.export_expires_at }
                    : undefined,
              }))}
            />
            <HistoCol
              title={tt("Tickets fermés")}
              empty="Aucun ticket"
              items={(historique.supports || []).map((s) => ({
                id: s.id,
                title: s.sujet,
                meta: fmtDate(s.date_creation),
                statut: s.statut,
                note: s.reponse,
              }))}
            />
          </div>
        </SectionProfil>
      )}

      {/* ═══════ SECTION 7 : ZONE SENSIBLE ═══════ */}
      <section className="panel p-6 lg:p-7 animate-slide-up" style={{ borderColor: '#FCA5A5' }}>
        <div className="flex items-center gap-3 mb-5">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center shadow-raise"
            style={{ background: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)' }}
          >
            <AlertTriangle className="h-4 w-4 text-white" strokeWidth={2.4} />
          </div>
          <div>
            <div className="label-micro" style={{ color: '#991B1B' }}>{tt("Zone sensible")}</div>
            <h2 className="section-title text-2xl">{tt("Actions irréversibles")}</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-red-200 bg-red-50/40 p-5">
            <div className="flex items-center gap-2 mb-2">
              <XCircle className="w-4 h-4 text-danger" />
              <h3 className="font-display text-lg text-ink-900">{tt("Résilier l'abonnement")}</h3>
            </div>
            <p className="text-xs text-ink-600 mb-4">{tt("Votre demande sera étudiée par notre équipe. L'accès reste actif jusqu'à la date de résiliation effective.")}</p>
            {(demandes_en_cours.resiliations?.length ?? 0) > 0 ? (
              <div className="text-xs flex items-center gap-2 p-2 rounded bg-white border border-ink-200">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>{tt("Une demande est déjà en cours.")}</span>
                <StatutPill statut={demandes_en_cours.resiliations[0].statut} />
              </div>
            ) : (
              <button onClick={() => setShowResilier(true)} className="btn-danger">
                <XCircle className="w-3.5 h-3.5" />{" "}{tt("Demander la résiliation")}</button>
            )}
          </div>

          <div className="rounded-lg border border-red-200 bg-red-50/40 p-5">
            <div className="flex items-center gap-2 mb-2">
              <Trash2 className="w-4 h-4 text-danger" />
              <h3 className="font-display text-lg text-ink-900">{tt("Supprimer / Exporter les données")}</h3>
            </div>
            <p className="text-xs text-ink-600 mb-4">{tt("Conformément au RGPD, vous pouvez demander l'export complet ou la suppression définitive de vos données.")}</p>
            {(demandes_en_cours.suppressions?.length ?? 0) > 0 ? (
              <div className="text-xs flex items-center gap-2 p-2 rounded bg-white border border-ink-200">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>{tt("Demande en cours ({{type_demande}}).", { type_demande: demandes_en_cours.suppressions[0].type_demande })}</span>
                <StatutPill statut={demandes_en_cours.suppressions[0].statut} />
              </div>
            ) : (
              <button onClick={() => setShowSupprimer(true)} className="btn-danger">
                <ShieldAlert className="w-3.5 h-3.5" />{" "}{tt("Ouvrir une demande RGPD")}</button>
            )}
          </div>
        </div>
      </section>

      {/* ═══════ MODALES ═══════ */}
      {showResilier && (
        <ResiliationModal
          onClose={() => setShowResilier(false)}
          onDone={() => { setShowResilier(false); loadAll(); }}
        />
      )}
      {showSupprimer && (
        <SuppressionModal
          onClose={() => setShowSupprimer(false)}
          onDone={() => { setShowSupprimer(false); loadAll(); }}
        />
      )}
      {showTicket && (
        <TicketModal
          onClose={() => setShowTicket(false)}
          onDone={() => { setShowTicket(false); loadAll(); }}
        />
      )}
    </div>
  );
}
/* ═══════════════════════════════════════════════════════════════════════
   SUB-COMPONENTS — PROFIL
   ═══════════════════════════════════════════════════════════════════════ */

function SectionProfil({
  step, eyebrow, title, icon: Icon, right, children,
}: {
  step: string; eyebrow: string; title: string; icon: any;
  right?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section className="panel p-6 lg:p-7 animate-slide-up">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-raise relative"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow:
              '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.4)',
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.4} />
          <span className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">
            {step}
          </span>
        </div>
        <div className="flex-1 section-rule mb-0 pb-3 flex items-end justify-between gap-3">
          <div>
            <div className="label-micro mb-1">{eyebrow}</div>
            <h2 className="section-title text-2xl">{title}</h2>
          </div>
          {right && <div className="pb-1">{right}</div>}
        </div>
      </div>
      {children}
    </section>
  );
}

function InfoRow({ icon: Icon, label, value, link }: { icon: any; label: string; value?: string | null; link?: boolean }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-md bg-white border border-ink-200 shadow-flat">
      <div className="h-9 w-9 shrink-0 rounded bg-ink-100 flex items-center justify-center">
        <Icon className="w-4 h-4 text-ink-600" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="label-micro">{label}</div>
        {value ? (
          link ? (
            <a href={value} target="_blank" rel="noreferrer" className="text-sm font-semibold text-ink-900 hover:text-accent-700 truncate block">
              {value}
            </a>
          ) : (
            <div className="text-sm font-semibold text-ink-900 truncate">{value}</div>
          )
        ) : (
          <div className="text-sm text-ink-400 italic">{tt("Non renseigné")}</div>
        )}
      </div>
    </div>
  );
}

function AutoCard({
  Icon, title, active, detail,
}: { Icon: any; title: string; active?: boolean; detail?: string }) {
  return (
    <div
      className="relative overflow-hidden rounded-lg p-4 bg-white border transition-all hover:-translate-y-0.5"
      style={{
        borderColor: active ? '#86EFAC' : '#D9D6C6',
        boxShadow: active
          ? '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px rgba(16,185,129,0.20)'
          : '0 1px 0 0 rgb(15 14 10 / 0.04)',
      }}
    >
      <div className="flex items-center gap-2.5 mb-2">
        <div
          className="h-8 w-8 rounded-md flex items-center justify-center shadow-raise"
          style={{
            background: active
              ? 'linear-gradient(135deg, #34D399 0%, #059669 100%)'
              : 'linear-gradient(135deg, #BFBBA8 0%, #6A6657 100%)',
          }}
        >
          <Icon className="w-4 h-4 text-white" strokeWidth={2.4} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-ink-900 truncate">{title}</div>
        </div>
        <span
          className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded"
          style={{
            background: active ? '#D1FAE5' : '#F4F2E6',
            color: active ? '#065F46' : '#6A6657',
          }}
        >
          {active ? tt("Actif") : tt("Inactif")}
        </span>
      </div>
      {detail && <div className="text-[11px] text-ink-500 mt-1">{detail}</div>}
    </div>
  );
}

function CountCard({ Icon, label, value }: { Icon: any; label: string; value: number }) {
  return (
    <div className="rounded-lg p-4 bg-white border border-ink-200 shadow-flat">
      <div className="flex items-center gap-2.5 mb-2">
        <div className="h-8 w-8 rounded bg-ink-100 flex items-center justify-center">
          <Icon className="w-4 h-4 text-ink-600" />
        </div>
        <span className="label-micro">{label}</span>
      </div>
      <div className="font-display text-[32px] leading-none text-ink-900 tracking-tight tabular-nums">
        {value}
      </div>
    </div>
  );
}

function TicketCard({ t, delay }: { t: Support; delay: number }) {
  const prio = PRIORITE_META[t.priorite] || PRIORITE_META.normale;
  return (
    <div
      className="panel p-4 animate-fade-in"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 shrink-0 rounded-md bg-ink-100 flex items-center justify-center">
          <MessageSquare className="w-4 h-4 text-ink-700" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-semibold text-ink-900 text-sm truncate">{t.sujet}</span>
            <StatutPill statut={t.statut} />
            <span
              className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded border"
              style={{ color: prio.color, borderColor: prio.color }}
            >
              {prio.label}
            </span>
            <span className="tag font-mono">{t.categorie}</span>
          </div>
          {t.message && <p className="text-xs text-ink-600 line-clamp-2">{t.message}</p>}
          <div className="mt-1.5 text-[11px] text-ink-400 font-mono">{tt("Ouvert le {{fmtDateTime}}", { fmtDateTime: fmtDateTime(t.date_creation) })}</div>
          {t.reponse && (
            <div className="mt-3 p-3 rounded bg-accent-50 border border-accent-200">
              <div className="label-micro mb-1">{tt("Réponse")}{" "}{t.reponse_par && `· ${t.reponse_par}`}</div>
              <p className="text-xs text-ink-800">{t.reponse}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type HistoItem = {
  id: string; title: string; meta: string; statut: string;
  note?: string | null;
  extra?: { label: string; url: string; expires?: string | null };
};

function HistoCol({ title, empty, items }: { title: string; empty: string; items: HistoItem[] }) {
  return (
    <div className="panel overflow-hidden">
      <div className="px-4 py-3 border-b-2 border-ink-200 bg-ink-100/70">
        <div className="font-display text-sm text-ink-900">{title}</div>
        <div className="label-micro mt-0.5">{tt("{{count}} entrée(s)", { count: items.length })}</div>
      </div>
      {items.length === 0 ? (
        <div className="py-10 text-center text-xs text-ink-500">{empty}</div>
      ) : (
        <div className="divide-y divide-ink-150">
          {items.map((it, i) => (
            <div key={it.id} className="p-3 animate-fade-in" style={{ animationDelay: `${i * 30}ms` }}>
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="text-sm font-semibold text-ink-900 line-clamp-2">{it.title}</div>
                <StatutPill statut={it.statut} />
              </div>
              <div className="text-[11px] text-ink-400 font-mono">{it.meta}</div>
              {it.note && <div className="mt-1.5 text-xs text-ink-600 line-clamp-2">{it.note}</div>}
              {it.extra && (
                <a href={it.extra.url} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:text-accent-800">
                  <Download className="w-3 h-3" /> {it.extra.label}
                  {it.extra.expires && <span className="text-ink-400 font-normal">{tt("· expire le {{fmtDate}}", { fmtDate: fmtDate(it.extra.expires) })}</span>}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MODALES — PROFIL
   ═══════════════════════════════════════════════════════════════════════ */

function ModalShell({
  title, subtitle, icon: Icon, danger, onClose, children,
}: { title: string; subtitle?: string; icon: any; danger?: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative panel max-w-lg w-full overflow-hidden animate-slide-up"
        style={{ background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 60%)' }}
      >
        <div className="px-5 py-4 border-b border-ink-200 flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-md flex items-center justify-center shadow-raise"
            style={{
              background: danger
                ? 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)'
                : 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            }}
          >
            <Icon className={`h-4 w-4 ${danger ? 'text-white' : 'text-ink-900'}`} strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display text-xl text-ink-900 leading-tight">{title}</div>
            {subtitle && <div className="text-xs text-ink-500 mt-0.5">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="btn-ghost h-8 w-8 p-0">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function ResiliationModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [raison, setRaison] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!raison.trim()) { toast.error(tt("La raison est requise")); return; }
    setSubmitting(true);
    try {
      await entrepriseDemanderResiliation({ raison: raison.trim(), details: details.trim() || undefined });
      toast.success(tt("Demande de résiliation enregistrée"));
      onDone();
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de la demande"));
    } finally {
      setSubmitting(false);
    }
  }

  const raisons = [
    'Trop cher',
    'Manque de fonctionnalités',
    'Migration vers un autre outil',
    'Activité arrêtée',
    'Autre',
  ];

  return (
    <ModalShell
      title={tt("Demander la résiliation")}
      subtitle={tt("Notre équipe vous recontactera pour confirmer")}
      icon={XCircle}
      danger
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label={tt("Raison principale")} required>
          <div className="grid grid-cols-2 gap-2">
            {raisons.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRaison(r)}
                className={`text-start text-sm px-3 py-2 rounded-md border transition ${
                  raison === r
                    ? 'border-accent-500 bg-accent-50 text-ink-900 font-semibold'
                    : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </Field>

        <Field label={tt("Détails complémentaires")} hint={tt("Aidez-nous à comprendre votre choix")}>
          <Textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">{tt("Annuler")}</button>
          <Button type="submit" variant="primary" loading={submitting} disabled={!raison.trim()}>
            <Send className="w-3.5 h-3.5" />{" "}{tt("Envoyer la demande")}</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function SuppressionModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [type, setType] = useState<'export' | 'suppression'>('export');
  const [raison, setRaison] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!raison.trim()) { toast.error(tt("La raison est requise")); return; }
    setSubmitting(true);
    try {
      await entrepriseDemanderSuppressionDonnees({
        type_demande: type,
        raison: raison.trim(),
        details: details.trim() || undefined,
      });
      toast.success(type === 'export' ? tt("Demande d'export enregistrée") : tt("Demande de suppression enregistrée"));
      onDone();
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de la demande"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      title={tt("Demande RGPD")}
      subtitle={tt("Export ou suppression définitive de vos données")}
      icon={ShieldAlert}
      danger
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label={tt("Type de demande")} required>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('export')}
              className={`text-start p-3 rounded-md border transition ${
                type === 'export'
                  ? 'border-accent-500 bg-accent-50'
                  : 'border-ink-200 bg-white hover:border-ink-300'
              }`}
            >
              <Download className="w-4 h-4 mb-1.5 text-ink-700" />
              <div className="text-sm font-semibold text-ink-900">{tt("Export")}</div>
              <div className="text-[11px] text-ink-500">{tt("Archive chiffrée téléchargeable")}</div>
            </button>
            <button
              type="button"
              onClick={() => setType('suppression')}
              className={`text-start p-3 rounded-md border transition ${
                type === 'suppression'
                  ? 'border-red-400 bg-red-50'
                  : 'border-ink-200 bg-white hover:border-ink-300'
              }`}
            >
              <Trash2 className="w-4 h-4 mb-1.5 text-danger" />
              <div className="text-sm font-semibold text-ink-900">{tt("Suppression")}</div>
              <div className="text-[11px] text-ink-500">{tt("Effacement définitif (irréversible)")}</div>
            </button>
          </div>
        </Field>

        <Field label={tt("Raison")} required>
          <Input value={raison} onChange={(e) => setRaison(e.target.value)} placeholder={tt("Ex. Fin d'activité, droit à l'oubli, …")} />
        </Field>

        <Field label={tt("Détails")} hint={tt("Précisions optionnelles")}>
          <Textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} />
        </Field>

        {type === 'suppression' && (
          <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span><strong>{tt("Action irréversible.")}</strong>{" "}{tt("Toutes vos données seront effacées après validation.")}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">{tt("Annuler")}</button>
          <Button type="submit" variant={type === 'suppression' ? 'primary' : 'accent'} loading={submitting} disabled={!raison.trim()}>
            <Send className="w-3.5 h-3.5" />{" "}{tt("Envoyer la demande")}</Button>
        </div>
      </form>
    </ModalShell>
  );
}

function TicketModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [sujet, setSujet] = useState('');
  const [message, setMessage] = useState('');
  const [categorie, setCategorie] = useState<'general' | 'technique' | 'facturation' | 'bug'>('general');
  const [priorite, setPriorite] = useState<'basse' | 'normale' | 'haute' | 'critique'>('normale');
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sujet.trim() || !message.trim()) { toast.error(tt("Sujet et message requis")); return; }
    setSubmitting(true);
    try {
      await entrepriseCreerTicketSupport({
        sujet: sujet.trim(),
        message: message.trim(),
        categorie,
        priorite,
      });
      toast.success(tt("Ticket envoyé"));
      onDone();
    } catch (e: any) {
      toast.error(e?.message || tt("Échec de l'envoi"));
    } finally {
      setSubmitting(false);
    }
  }

  const cats: Array<typeof categorie> = ['general', 'technique', 'facturation', 'bug'];
  const prios: Array<typeof priorite> = ['basse', 'normale', 'haute', 'critique'];

  return (
    <ModalShell
      title={tt("Nouveau ticket de support")}
      subtitle={tt("Notre équipe vous répondra rapidement")}
      icon={MessageSquare}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label={tt("Sujet")} required>
          <Input value={sujet} onChange={(e) => setSujet(e.target.value)} placeholder={tt("Ex. Problème de connexion")} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={tt("Catégorie")}>
            <div className="flex flex-wrap gap-1.5">
              {cats.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategorie(c)}
                  className={`tag capitalize cursor-pointer ${categorie === c ? 'tag-accent' : ''}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </Field>

          <Field label={tt("Priorité")}>
            <div className="flex flex-wrap gap-1.5">
              {prios.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorite(p)}
                  className={`tag capitalize cursor-pointer ${priorite === p ? 'tag-accent' : ''}`}
                >
                  {PRIORITE_META[p].label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <Field label={tt("Message")} required>
          <Textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={tt("Décrivez votre demande en détail…")}
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost">{tt("Annuler")}</button>
          <Button type="submit" variant="accent" loading={submitting} disabled={!sujet.trim() || !message.trim()}>
            <Send className="w-3.5 h-3.5" />{" "}{tt("Envoyer")}</Button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   2) PARAMÈTRES
   ════════════════════════════════════════════════════════════════════════ */

function ParametresSection() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<Profile>({});
  const [info, setInfo] = useState<ScheduleInfo | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [matricule, setMatricule] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [notFound, setNotFound] = useState(false);


  // ── Localisation ────────────────────────────────────────
  const [savingLocation, setSavingLocation] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [p, i] = await Promise.all([
          authGetProfile(),
          paramsScheduleInfo(),
        ]);
        setProfile(p || {});
        setInfo(i || null);
      } catch (e: any) {
        toast.error(e?.message || tt("Erreur de chargement"));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await authUpdateProfile(profile);
      toast.success(tt("Profil mis à jour"));
    } catch (err: any) {
      toast.error(err?.message || tt("Échec de la mise à jour"));
    } finally {
      setSaving(false);
    }
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const res = await paramsLoadSchedule(f);
      toast.success(tt("Planning chargé"));
      setInfo({
        file_name: f.name,
        uploaded_at: new Date().toISOString(),
        employees_loaded: res?.employees_loaded ?? res?.total ?? 0,
        recognized: res?.recognized ?? 0,
        unknown: res?.unknown ?? 0,
      });
    } catch (err: any) {
      toast.error(err?.message || tt("Échec du chargement"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!matricule.trim()) return;
    setSearching(true);
    setNotFound(false);
    setResult(null);
    try {
      const r = await paramsSearchSchedule(matricule.trim());
      if (!r || !r.matricule) {
        setNotFound(true);
      } else {
        const semaine = JOURS_ORDRE.map((j) => {
          const row = (r.semaine || []).find((w: WeekRow) => w.jour?.toLowerCase() === j);
          return row || { jour: j };
        });
        setResult({ ...r, semaine });
      }
    } catch (err: any) {
      toast.error(err?.message || tt("Erreur de recherche"));
    } finally {
      setSearching(false);
    }
  }

  

  const handleMapClick = (lat: number, lng: number) => {
    setProfile(prev => ({ ...prev, siege_lat: lat, siege_lon: lng }));
  };

  async function saveLocation() {
    
    setSavingLocation(true);
    try {
      await authUpdateProfile({
        siege_lat: profile.siege_lat,
        siege_lon: profile.siege_lon,
      });
      toast.success(tt("Localisation enregistrée"));
    } catch (err: any) {
      toast.error(err?.message || tt("Échec de l’enregistrement"));
    } finally {
      setSavingLocation(false);
    }
  }

  if (loading) return <LoadingBlock />;

  const total = info?.employees_loaded ?? 0;
  const reconnus = info?.recognized ?? 0;
  const inconnus = info?.unknown ?? 0;

  return (
    <div className="relative space-y-6 pb-16 animate-fade-in">
      {/* ═══════ HERO ═══════ */}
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
          style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.35) 0%, transparent 70%)' }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative px-6 lg:px-8 py-6">
          <div className="label-micro mb-3 flex items-center gap-2">
            <Sparkles className="h-3 w-3 text-accent-600" />{tt("Configuration · Administration")}</div>
          <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">{tt("Paramètres de")}{" "}<em className="not-italic relative inline-block">
              <span className="relative z-10 text-gradient-y">{tt("l'entreprise")}</span>
              <span
                className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)' }}
              />
            </em>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-600">{tt("Profil, planning hebdomadaire, localisation, sécurité IP.")}</p>
        </div>
      </header>

      {/* ═══════ SECTION 1 : PROFIL ═══════ */}
      <SectionParams step="1" eyebrow={tt("Identité")} title={tt("Profil entreprise")} icon={Building2}>

        <form onSubmit={onSaveProfile} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <Field label={tt("Nom de l'entreprise")} required>
            <Input
              value={profile.nom || ''}
              onChange={(e) => setProfile({ ...profile, nom: e.target.value })}
              placeholder={tt("Ex. EmploiDakar SARL")}
            />
          </Field>

          <Field label={tt("Secteur d'activité")}>
            <Input
              value={profile.secteur || ''}
              onChange={(e) => setProfile({ ...profile, secteur: e.target.value })}
              placeholder={tt("Ex. Services")}
            />
          </Field>

          <Field label={tt("Téléphone")}>
            <Input
              value={profile.telephone || ''}
              onChange={(e) => setProfile({ ...profile, telephone: e.target.value })}
              placeholder="+221 ..."
            />
          </Field>

          <Field label={tt("Site web")}>
            <Input
              value={profile.site_web || ''}
              onChange={(e) => setProfile({ ...profile, site_web: e.target.value })}
              placeholder="https://..."
            />
          </Field>

          <div className="md:col-span-2">
            <Field label={tt("Adresse")}>
              <Input
                value={profile.adresse || ''}
                onChange={(e) => setProfile({ ...profile, adresse: e.target.value })}
                placeholder={tt("Adresse complète")}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label={tt("Description")} hint={tt("Brève présentation de l'entreprise")}>
              <Textarea
                rows={3}
                value={profile.description || ''}
                onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              />
            </Field>
          </div>

          <div className="md:col-span-2 flex justify-end pt-2">
            <Button type="submit" variant="accent" loading={saving}>
              <Settings className="h-3.5 w-3.5" />{tt("Enregistrer le profil")}</Button>
          </div>
        </form>
      </SectionParams>

      {/* ═══════ SECTION 2 : LOCALISATION DU SIÈGE ═══════ */}
      <SectionParams step="2" eyebrow={tt("Géographie")} title={tt("Localisation du siège")} icon={MapPin}>
        <div className="space-y-4">
          <div className="panel-accent p-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-accent-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-ink-800">{tt("Zone de sécurité de 40 km")}</p>
                <p className="text-xs text-ink-600 mt-1">{tt("La position du siège définit un périmètre de 40 km dans lequel les connexions IP sont autorisées.")}</p>
              </div>
            </div>
          </div>

          <Suspense fallback={<div className="h-[300px] bg-ink-100 rounded-lg flex items-center justify-center"><Loader2 className="animate-spin" /></div>}>
            <MapComponent
              lat={profile.siege_lat ?? null}
              lng={profile.siege_lon ?? null}
              onMapClick={handleMapClick}
            />
          </Suspense>

          {(profile.siege_lat && profile.siege_lon) && (
            <div className="panel p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-100 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-accent-600" />
                </div>
                <div>
                  <p className="text-xs text-ink-500">{tt("Coordonnées sélectionnées")}</p>
                  <p className="text-sm font-mono font-medium text-ink-800">
                    {profile.siege_lat.toFixed(6)}, {profile.siege_lon.toFixed(6)}
                  </p>
                </div>
                <button
                  onClick={() => setProfile({ ...profile, siege_lat: null, siege_lon: null })}
                  className="ms-auto btn-ghost h-8 px-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={saveLocation} variant="accent" loading={savingLocation} disabled={!profile.siege_lat}>
              <MapPin className="h-3.5 w-3.5" />{tt("Enregistrer la position")}</Button>
          </div>

          <p className="text-xs text-ink-400">{tt("Cliquez sur la carte pour définir l'emplacement exact de votre siège social.")}</p>
        </div>
      </SectionParams>


      {/* ═══════ SECTION 3 : PLANNING ═══════ */}
      <SectionParams step="3" eyebrow={tt("Données")} title={tt("Planning hebdomadaire")} icon={FileSpreadsheet}>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* ── Upload ── */}
          <div className="lg:col-span-2">
            <div
              className="relative overflow-hidden rounded-lg p-5 h-full"
              style={{
                background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)',
                border: '1.5px solid #F5C518',
                boxShadow: '0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px rgba(245,197,24,0.25)',
              }}
            >
              <div
                className="absolute -top-12 -end-12 h-32 w-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.3) 0%, transparent 70%)' }}
              />
              <div className="relative">
                <div className="flex items-center gap-2.5 mb-4">
                  <div
                    className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
                    style={{
                      background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                      boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)',
                    }}
                  >
                    <FileUp className="h-4 w-4 text-ink-900" strokeWidth={2.4} />
                  </div>
                  <div>
                    <div className="label-micro">{tt("Fichier actuel")}</div>
                    <div className="font-display text-lg text-ink-900 leading-tight">{tt("Source de données")}</div>
                  </div>
                </div>

                {info?.file_name ? (
                  <div className="bg-white rounded-md border border-ink-200 p-3 shadow-flat mb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" strokeWidth={2.6} />
                      <span className="label-micro text-success normal-case tracking-normal">{tt("Chargé")}</span>
                    </div>
                    <div className="text-sm font-semibold text-ink-900 truncate">{info.file_name}</div>
                    {info.uploaded_at && (
                      <div className="text-[11px] font-mono tabular-nums text-ink-500 mt-1">
                        {new Date(info.uploaded_at).toLocaleString(appLocale())}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-white rounded-md border-2 border-dashed border-ink-300 p-5 text-center mb-4">
                    <FileSpreadsheet className="h-7 w-7 text-ink-400 mx-auto mb-2" strokeWidth={1.5} />
                    <div className="text-sm font-semibold text-ink-700">{tt("Aucun fichier chargé")}</div>
                    <div className="text-[11px] text-ink-500 mt-0.5">{tt("Téléversez un planning pour commencer")}</div>
                  </div>
                )}

                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={onUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="accent"
                  loading={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="w-full"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {info?.file_name ? tt("Remplacer le fichier") : tt("Charger un fichier")}
                </Button>

                <div className="mt-3 flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="tag font-mono">.xlsx</span>
                  <span className="tag font-mono">.xls</span>
                  <span className="tag font-mono">.csv</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Stats reconnaissance ── */}
          <div className="lg:col-span-3">
            <div className="space-y-3 h-full">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <StatCard
                  icon={User}
                  label={tt("Total fichier")}
                  value={total}
                  tone="ink"
                />
                <KpiCardBar
                  label={tt("Reconnus")}
                  value={reconnus}
                  total={total}
                  tone="emerald"
                  icon={CheckCircle2}
                />
                <KpiCardBar
                  label={tt("Inconnus")}
                  value={inconnus}
                  total={total}
                  tone="rose"
                  icon={AlertTriangle}
                />
              </div>

              {total > 0 && inconnus > 0 && (
                <div
                  className="relative overflow-hidden rounded-lg p-4 flex items-start gap-3"
                  style={{
                    background: 'linear-gradient(180deg, #FFFBEB 0%, #FFFFFF 100%)',
                    border: '1.5px solid #FCD34D',
                    boxShadow: '0 2px 6px -1px rgba(245,158,11,0.25)',
                  }}
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white shadow-raise"
                    style={{ background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)' }}
                  >
                    <AlertTriangle className="h-4 w-4" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-amber-900 mb-0.5">{tt("{{count}} matricule(s) non reconnu(s)", { count: inconnus })}</div>
                    <div className="text-[12px] text-amber-800/80 leading-relaxed">{tt("Vérifiez la cohérence du fichier avec votre base employés. Les matricules doivent correspondre exactement.")}</div>
                  </div>
                </div>
              )}

              {total > 0 && inconnus === 0 && (
                <div
                  className="relative overflow-hidden rounded-lg p-4 flex items-start gap-3"
                  style={{
                    background: 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)',
                    border: '1.5px solid #86EFAC',
                    boxShadow: '0 2px 6px -1px rgba(16,185,129,0.25)',
                  }}
                >
                  <div
                    className="h-9 w-9 shrink-0 rounded-md flex items-center justify-center text-white shadow-raise"
                    style={{ background: 'linear-gradient(135deg, #34D399 0%, #059669 100%)' }}
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-emerald-900 mb-0.5">{tt("Tous les matricules ont été reconnus")}</div>
                    <div className="text-[12px] text-emerald-800/80 leading-relaxed">{tt("Le fichier est parfaitement aligné avec votre base employés.")}</div>
                  </div>
                </div>
              )}

              {total === 0 && (
                <div className="panel py-12 text-center">
                  <div
                    className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border-2 border-ink-200 shadow-raise mb-3"
                  >
                    <FileSpreadsheet className="h-6 w-6 text-ink-400" />
                  </div>
                  <div className="font-display text-lg text-ink-900">{tt("Aucune donnée à analyser")}</div>
                  <p className="mt-1 text-xs text-ink-500 px-4">{tt("Chargez un fichier pour voir les statistiques de reconnaissance.")}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </SectionParams>

      {/* ═══════ SECTION 5 : RECHERCHE ═══════ */}
      <SectionParams step="4" eyebrow={tt("Consultation")} title={tt("Recherche par matricule")} icon={Search}>
        <form onSubmit={onSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mb-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={matricule}
              onChange={(e) => setMatricule(e.target.value)}
              placeholder={tt("Saisir un matricule (ex : EMP-001)")}
              className="ps-9 pe-9 font-mono h-11"
            />
            {matricule && (
              <button
                type="button"
                onClick={() => { setMatricule(''); setResult(null); setNotFound(false); }}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button type="submit" variant="accent" loading={searching} disabled={!matricule.trim()}>
            <Search className="h-3.5 w-3.5" />{tt("Rechercher")}</Button>
        </form>

        {notFound && (
          <div className="panel py-14 text-center animate-fade-in">
            <div
              className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-white border-2 border-ink-200 shadow-raise mb-3"
            >
              <Search className="h-6 w-6 text-ink-400" />
            </div>
            <div className="font-display text-lg text-ink-900 mb-1">{tt("Aucun résultat")}</div>
            <p className="text-xs text-ink-500">{tt("Aucun planning trouvé pour le matricule")}{" "}<span className="font-mono font-semibold text-ink-900 bg-ink-100 px-1.5 py-0.5 rounded">
                {matricule}
              </span>
            </p>
          </div>
        )}

        {result && (
          <div className="animate-fade-in space-y-5">
            {/* Identité employé */}
            <div
              className="relative panel overflow-hidden p-5"
              style={{ background: 'linear-gradient(180deg, #FFFDF2 0%, #FFFFFF 100%)' }}
            >
              <div
                className="absolute -top-12 -end-12 h-32 w-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(245,197,24,0.25) 0%, transparent 70%)' }}
              />
              <div className="relative flex items-center gap-4">
                <div
                  className="h-16 w-16 shrink-0 bg-white rounded-lg flex items-center justify-center
                             font-display text-2xl font-bold text-ink-900 shadow-raise"
                  style={{ border: '2px solid #F5C518' }}
                >
                  {((result.prenom?.[0] || '') + (result.nom?.[0] || '')).toUpperCase() || '?'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-2xl text-ink-900 leading-tight">
                    {result.prenom || ''}{' '}
                    <em className="not-italic text-gradient-y">{result.nom || ''}</em>
                  </div>
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-semibold text-ink-700 bg-white border border-ink-200 rounded px-2 py-0.5 shadow-flat">
                      {result.matricule}
                    </span>
                    {result.poste && <span className="tag-accent">{result.poste}</span>}
                  </div>
                </div>
              </div>
            </div>

            {/* Semaine — table */}
            <div className="panel overflow-hidden">
              <div className="px-5 py-3 border-b-2 border-ink-200 bg-ink-100/70 flex items-center gap-2.5">
                <div
                  className="h-7 w-7 rounded-md flex items-center justify-center text-ink-900 shadow-flat"
                  style={{
                    background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                    boxShadow: 'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                  }}
                >
                  <Calendar className="h-3.5 w-3.5" strokeWidth={2.4} />
                </div>
                <div className="font-display text-base text-ink-900 leading-tight">{tt("Semaine type")}</div>
                <span className="ms-auto tag-accent">
                  {result.semaine.filter((r) => r.debut || r.fin).length}{" "}{tt("jour(s) travaillé(s)", { count: result.semaine.filter((r) => r.debut || r.fin).length })}</span>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-ink-200 bg-ink-100/40">
                    <th className="text-start px-4 py-2.5 label-micro">{tt("Jour")}</th>
                    <th className="text-start px-4 py-2.5 label-micro">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />{" "}{tt("Début")}</span>
                    </th>
                    <th className="text-start px-4 py-2.5 label-micro">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />{" "}{tt("Fin")}</span>
                    </th>
                    <th className="text-start px-4 py-2.5 label-micro">
                      <span className="inline-flex items-center gap-1.5">
                        <Coffee className="h-3 w-3" />{" "}{tt("Pause")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.semaine.map((row, i) => {
                    const off = !row.debut && !row.fin;
                    return (
                      <tr
                        key={row.jour}
                        className={[
                          'border-b border-ink-150 last:border-0 transition-colors animate-fade-in',
                          off ? 'bg-ink-50/60' : 'hover:bg-accent-50/60',
                        ].join(' ')}
                        style={{ animationDelay: `${i * 30}ms` }}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={[
                                'h-7 w-7 rounded-md flex items-center justify-center font-mono text-[10px] font-bold shadow-flat',
                                off ? 'bg-ink-100 text-ink-400 border border-ink-200' : 'text-ink-900',
                              ].join(' ')}
                              style={
                                !off
                                  ? {
                                      background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
                                      boxShadow: 'inset 0 1px 0 0 rgb(255 255 255 / 0.6), 0 1px 0 0 rgb(184 136 0 / 0.4)',
                                    }
                                  : undefined
                              }
                            >
                              {JOURS_COURTS[row.jour] || '—'}
                            </span>
                            <span
                              className={[
                                'capitalize font-semibold',
                                off ? 'text-ink-400' : 'text-ink-900',
                              ].join(' ')}
                            >
                              {row.jour}
                            </span>
                            {off && (
                              <span className="tag" style={{ background: '#F4F2E6', color: '#6A6657' }}>{tt("Repos")}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {row.debut ? (
                            <span className="font-bold text-ink-900">{row.debut}</span>
                          ) : (
                            <span className="text-ink-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {row.fin ? (
                            <span className="font-bold text-ink-900">{row.fin}</span>
                          ) : (
                            <span className="text-ink-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-ink-700">
                          {row.pause || <span className="text-ink-300">—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SectionParams>

      {/* ═══════ CARTE REDIRECTION IMPORT DB ═══════ */}
      <Link 
        to="/app/import"
        className="panel p-6 lg:p-7 animate-slide-up block cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-0.5"
        style={{ border: '1.5px solid #D9D6C6' }}
      >
        <div className="flex items-center gap-4">
          <div 
            className="h-12 w-12 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)', boxShadow: '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7)' }}
          >
            <Database className="h-5 w-5 text-ink-900" strokeWidth={2.2} />
          </div>
          <div className="flex-1">
            <div className="label-micro mb-1">{tt("Import avancé")}</div>
            <h3 className="font-display text-xl text-ink-900">{tt("Base de données externe")}</h3>
            <p className="text-sm text-ink-600 mt-1">{tt("Connectez MySQL, PostgreSQL, MongoDB ou importez via SSH.")}</p>
          </div>
          <div className="h-10 w-10 rounded-full bg-ink-100 flex items-center justify-center">
            <ArrowRight className="h-4 w-4 text-ink-500" />
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ════════ SUB-COMPONENTS — PARAMÈTRES ════════ */

function SectionParams({
  step, eyebrow, title, icon: Icon, children,
}: {
  step: string;
  eyebrow: string;
  title: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-6 lg:p-7 animate-slide-up">
      <div className="flex items-center gap-3 mb-6">
        <div
          className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 shrink-0 shadow-raise relative"
          style={{
            background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            boxShadow:
              '0 1px 0 0 rgb(184 136 0 / 0.5), inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 2px 8px -2px rgb(245 197 24 / 0.4)',
          }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.4} />
          <span className="absolute -top-1.5 -end-1.5 h-5 w-5 rounded bg-ink-900 text-white text-[10px] font-mono font-bold flex items-center justify-center shadow-flat">
            {step}
          </span>
        </div>
        <div className="flex-1 section-rule mb-0 pb-3">
          <div className="label-micro mb-1">{eyebrow}</div>
          <h2 className="section-title text-2xl">{title}</h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function StatCard({
  icon: Icon, label, value, tone,
}: { icon: any; label: string; value: number; tone: 'ink' | 'emerald' | 'amber' | 'rose' }) {
  const tones = {
    ink:     { border: '#D9D6C6', text: '#2F2D24', accent: 'linear-gradient(135deg, #928E7C 0%, #494638 100%)', glow: 'rgba(74, 70, 56, 0.2)' },
    emerald: { border: '#A7F3D0', text: '#065F46', accent: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.3)' },
    amber:   { border: '#FDE68A', text: '#92400E', accent: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', glow: 'rgba(245, 158, 11, 0.3)' },
    rose:    { border: '#FECACA', text: '#991B1B', accent: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', glow: 'rgba(239, 68, 68, 0.3)' },
  }[tone];

  return (
    <div
      className="relative overflow-hidden rounded-lg px-4 py-3.5 bg-white transition-all hover:-translate-y-0.5"
      style={{
        border: `1.5px solid ${tones.border}`,
        boxShadow: `0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px ${tones.glow}`,
      }}
    >
      <div className="flex items-center gap-2.5 mb-2">
        <div
          className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
          style={{ background: tones.accent }}
        >
          <Icon className="h-4 w-4 text-white" strokeWidth={2.4} />
        </div>
        <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
      </div>
      <div
        className="font-display text-[36px] leading-none tracking-tight num"
        style={{ fontWeight: 400, color: tones.text, letterSpacing: '-0.035em' }}
      >
        {value}
      </div>
    </div>
  );
}

function KpiCardBar({
  icon: Icon, label, value, total, tone,
}: {
  icon: any;
  label: string;
  value: number;
  total: number;
  tone: 'emerald' | 'rose';
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const tones = {
    emerald: { border: '#A7F3D0', text: '#065F46', accent: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', bar: 'linear-gradient(90deg, #34D399 0%, #059669 100%)', glow: 'rgba(16, 185, 129, 0.3)', bg: 'linear-gradient(180deg, #F0FDF4 0%, #FFFFFF 100%)' },
    rose:    { border: '#FECACA', text: '#991B1B', accent: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)', bar: 'linear-gradient(90deg, #F87171 0%, #DC2626 100%)', glow: 'rgba(239, 68, 68, 0.3)', bg: 'linear-gradient(180deg, #FFF5F5 0%, #FFFFFF 100%)' },
  }[tone];

  return (
    <div
      className="relative overflow-hidden rounded-lg px-4 py-3.5 transition-all hover:-translate-y-0.5"
      style={{
        background: tones.bg,
        border: `1.5px solid ${tones.border}`,
        boxShadow: `0 1px 0 0 rgb(15 14 10 / 0.04), 0 2px 6px -1px ${tones.glow}`,
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div
            className="h-9 w-9 rounded-md flex items-center justify-center shadow-raise"
            style={{ background: tones.accent }}
          >
            <Icon className="h-4 w-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="label-micro" style={{ color: tones.text, opacity: 0.75 }}>{label}</span>
        </div>
        <span
          className="text-[11px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded bg-white/80 border"
          style={{ color: tones.text, borderColor: tones.border }}
        >
          {pct}%
        </span>
      </div>
      <div className="flex items-baseline gap-1.5 mb-2">
        <div
          className="font-display text-[36px] leading-none tracking-tight num"
          style={{ fontWeight: 400, color: tones.text, letterSpacing: '-0.035em' }}
        >
          {value}
        </div>
        <span className="text-xs font-mono text-ink-500 tabular-nums">/ {total}</span>
      </div>
      <div className="h-[5px] bg-white rounded-full overflow-hidden border border-ink-100">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${Math.max(2, pct)}%`, background: tones.bar }}
        />
      </div>
    </div>
  );
}