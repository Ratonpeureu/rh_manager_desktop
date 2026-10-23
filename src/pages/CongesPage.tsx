import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Ban,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  FileText,
  History,
  Layers,
  PalmtreeIcon as Palmtree,
  Pencil,
  PlusCircle,
  RefreshCw,
  Save,
  Settings2,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  congesAjusterSolde,
  congesApprouverDemande,
  congesAnnulerDemande,
  congesCalendrierEvents,
  congesCloturerTermines,
  congesCreateType,
  congesDeleteType,
  congesGetSolde,
  congesListDemandes,
  congesListTypes,
  congesRejeterDemande,
  congesSeedTypes,
  congesSoldesGlobal,
  congesTableauDeBord,
  congesUpdateType,
  type AjustementSoldeBody,
  type CalendrierEvent,
  type SoldeGlobalEmploye,
  type TypeCongeBody,
} from "@/lib/api_routes/conge_api";

import { getEmployes } from "@/lib/api_routes/emp_api";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { LoadingBlock, Spinner } from "@/components/ui/Spinner";
import { SlidePanelLayout } from "@/components/components_prodac/ui/SlidePanelLayout";
import {
  Avatar,
  EmptyState,
  PageHeader,
  StatusBadge,
} from "@/components/Helper";

/* ════════════════════════════════════════════════════════════════════════
   CONSTANTES
════════════════════════════════════════════════════════════════════════ */

const PANEL_WIDTH = "min(580px, 94vw)";

const JOURS_SEMAINE = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
];

const STATUTS = [
  { value: "", label: "Tous les statuts" },
  { value: "en_attente", label: "En attente" },
  { value: "approuve", label: "Approuvé" },
  { value: "en_cours", label: "En cours" },
  { value: "termine", label: "Terminé" },
  { value: "rejete", label: "Rejeté" },
  { value: "annule", label: "Annulé" },
];

const MODES_ACQUISITION = [
  { value: "mensuel", label: "Mensuel" },
  { value: "annuel", label: "Annuel" },
  { value: "manuel", label: "Manuel" },
  { value: "aucun", label: "Aucun" },
];

const IMPACTS_PAIE = [
  { value: "conge_paye", label: "Congé payé" },
  { value: "sans_solde", label: "Sans solde" },
  { value: "maintien_complet", label: "Maintien complet" },
  { value: "indemnise", label: "Indemnisé" },
];

/* ════════════════════════════════════════════════════════════════════════
   HELPERS DE PRÉSENTATION
   Aucun calcul métier : les congés visibles proviennent du backend.
════════════════════════════════════════════════════════════════════════ */

function fmtJours(value?: number | null) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }

  const nombre = Number(value);
  return `${nombre % 1 === 0 ? nombre : nombre.toFixed(1)} j`;
}

function empLabel(employe: any) {
  if (!employe) return "";
  return `${employe.nom ?? ""} ${employe.prenom ?? ""}`.trim();
}

function toEmployeeMap(employes: any[]) {
  const map: Record<string, any> = {};

  employes.forEach((employe) => {
    map[String(employe.id)] = employe;
  });

  return map;
}

function toIsoDate(annee: number, mois: number, jour: number) {
  return `${annee}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

function formatMois(annee: number, mois: number) {
  return new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
  }).format(new Date(annee, mois - 1, 1));
}

function formatDateLongue(date: string) {
  const parsed = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function calendarCells(annee: number, mois: number) {
  const firstDay = new Date(annee, mois - 1, 1);
  const lastDay = new Date(annee, mois, 0);

  // Dimanche (0) devient la dernière colonne.
  const before = (firstDay.getDay() + 6) % 7;
  const cells: Array<number | null> = [];

  for (let index = 0; index < before; index += 1) {
    cells.push(null);
  }

  for (let jour = 1; jour <= lastDay.getDate(); jour += 1) {
    cells.push(jour);
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

/* ════════════════════════════════════════════════════════════════════════
   COMPOSANTS COMMUNS
════════════════════════════════════════════════════════════════════════ */

function PanelHeader({
  icon: Icon,
  title,
  subtitle,
  onClose,
}: {
  icon: React.ElementType;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <header className="sticky top-0 z-10 flex shrink-0 items-center gap-3 border-b border-ink-200 bg-paper/95 px-5 py-4 backdrop-blur">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-accent-400 shadow-raise">
        <Icon className="h-5 w-5" />
      </span>

      <div className="min-w-0 flex-1">
        <h2 className="truncate font-display text-xl leading-tight text-ink-900">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-0.5 truncate text-xs text-ink-500">{subtitle}</p>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer le panneau"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 focus:outline-none focus:ring-2 focus:ring-accent-400"
      >
        <X className="h-5 w-5" />
      </button>
    </header>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-dashed border-ink-200 py-2.5 last:border-b-0">
      <span className="text-sm text-ink-600">{label}</span>
      <div className="text-right">{children}</div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string | number;
  sub: string;
  tone: "amber" | "emerald" | "rose";
}) {
  const tones = {
    amber: {
      border: "#FDE68A",
      label: "text-amber-800",
      value: "text-amber-700",
      fill: "#F59E0B",
      soft: "#FFF8E7",
    },
    emerald: {
      border: "#A7F3D0",
      label: "text-emerald-800",
      value: "text-emerald-700",
      fill: "#10B981",
      soft: "#ECFDF5",
    },
    rose: {
      border: "#FECDD3",
      label: "text-rose-800",
      value: "text-rose-700",
      fill: "#F43F5E",
      soft: "#FFF1F2",
    },
  }[tone];

  return (
    <article
      className="relative overflow-hidden rounded-xl border bg-white p-4 shadow-flat"
      style={{ borderColor: tones.border }}
    >
      <span
        className="absolute bottom-0 left-0 top-0 w-1"
        style={{ background: tones.fill }}
      />

      <div
        className="absolute -right-6 -top-8 h-24 w-24 rounded-full opacity-80 blur-2xl"
        style={{ background: tones.soft }}
      />

      <div className="relative pl-2">
        <div className={`label-micro ${tones.label}`}>{label}</div>
        <div className={`mt-1 font-display text-3xl ${tones.value}`}>
          {value}
        </div>
        <p className="mt-1 text-[11px] text-ink-500">{sub}</p>
      </div>
    </article>
  );
}

function SoldeStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-ink-200 bg-white px-2.5 py-2">
      <div className="text-[10px] text-ink-500">{label}</div>
      <div className="font-mono text-[12px] font-semibold text-ink-900">
        {value}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   PAGE PRINCIPALE
════════════════════════════════════════════════════════════════════════ */

type CongesMode = "demandes" | "gestion";

const MODES: {
  key: CongesMode;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "demandes", label: "Calendrier & demandes", icon: CalendarDays },
  { key: "gestion", label: "Gestion congé", icon: Settings2 },
];

export function CongesSection() {
  const [mode, setMode] = useState<CongesMode>("demandes");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="RH · Congés & absences"
        title="Gestion des"
        highlight="congés"
        subtitle="Planifiez, visualisez et traitez les demandes de congé depuis une seule vue."
        glow="rgba(245,197,24,0.32)"
        icon={Palmtree}
        actions={
          <div className="inline-flex flex-wrap items-center rounded-lg border-2 border-ink-200 bg-white p-1 shadow-flat">
            {MODES.map((item) => {
              const active = mode === item.key;
              const Icon = item.icon;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setMode(item.key)}
                  className={[
                    "inline-flex h-9 items-center gap-2 rounded-md px-4 text-[12px] font-semibold transition-all",
                    active
                      ? "scale-[1.02] text-white"
                      : "text-ink-700 hover:bg-ink-50",
                  ].join(" ")}
                  style={
                    active
                      ? {
                          background:
                            "linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)",
                          boxShadow: "0 1px 0 0 rgb(15 14 10 / 0.5)",
                        }
                      : undefined
                  }
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                  {item.label}
                </button>
              );
            })}
          </div>
        }
      />

      {mode === "demandes" && <DemandesCalendrierView />}
      {mode === "gestion" && <GestionView />}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   DEMANDES & CALENDRIER
   Les événements de congé proviennent exclusivement de :
   GET /api/conges/calendrier/{annee}/{mois}
════════════════════════════════════════════════════════════════════════ */
function DemandesCalendrierView() {
  const today = new Date();

  const [annee, setAnnee] = useState(today.getFullYear());
  const [mois, setMois] = useState(today.getMonth() + 1);

  const [selectedDate, setSelectedDate] = useState(
    toIsoDate(today.getFullYear(), today.getMonth() + 1, today.getDate()),
  );

  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>(null);
  const [events, setEvents] = useState<CalendrierEvent[]>([]);
  const [demandes, setDemandes] = useState<any[]>([]);
  const [allDemandes, setAllDemandes] = useState<any[]>([]);
  const [employes, setEmployes] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);

  const [statut, setStatut] = useState("");
  const [typeConge, setTypeConge] = useState("");
  const [employeId, setEmployeId] = useState("");

  const [openId, setOpenId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState("");
  const [clotureBusy, setClotureBusy] = useState(false);

  const moisOptions = useMemo(() => getMoisDropdown(), []);

  const load = useCallback(async () => {
    setLoading(true);

    const periode = getBornesMois(annee, mois);

    try {
      const [
        tableau,
        calendrier,
        demandesFiltrees,
        toutesDemandes,
        employesResult,
        typesResult,
      ] = await Promise.all([
        congesTableauDeBord(),

        congesCalendrierEvents(annee, mois),

        congesListDemandes({
          statut: statut || undefined,
          type_conge: typeConge || undefined,
          employe_id: employeId || undefined,

          // Le backend reçoit la période.
          du: periode.du,
          au: periode.au,
        }),

        // Utilisé uniquement pour ouvrir le panneau détail.
        congesListDemandes(),

        getEmployes(true),

        congesListTypes(false),
      ]);

      setDashboard(tableau);

      setEvents(
        Array.isArray(calendrier?.events) ? calendrier.events : [],
      );

      setDemandes(
        Array.isArray(demandesFiltrees) ? demandesFiltrees : [],
      );

      setAllDemandes(
        Array.isArray(toutesDemandes) ? toutesDemandes : [],
      );

      setEmployes(
        Array.isArray(employesResult) ? employesResult : [],
      );

      setTypes(
        Array.isArray(typesResult) ? typesResult : [],
      );
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur de chargement");

      setDashboard(null);
      setEvents([]);
      setDemandes([]);
      setAllDemandes([]);
    } finally {
      setLoading(false);
    }
  }, [annee, mois, statut, typeConge, employeId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setSelectedDate(toIsoDate(annee, mois, 1));
  }, [annee, mois]);

  const empMap = useMemo(
    () => toEmployeeMap(employes),
    [employes],
  );

  const typeMap = useMemo(() => {
    const map: Record<string, any> = {};

    types.forEach((type) => {
      map[type.code] = type;
    });

    return map;
  }, [types]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendrierEvent[]> = {};

    events.forEach((event) => {
      if (!map[event.date]) {
        map[event.date] = [];
      }

      map[event.date].push(event);
    });

    return map;
  }, [events]);

  const eventsForSelectedDate = eventsByDate[selectedDate] ?? [];

  const selectedDemande = useMemo(() => {
    if (!openId) {
      return null;
    }

    return (
      allDemandes.find(
        (demande) => String(demande.id) === String(openId),
      ) ?? null
    );
  }, [allDemandes, openId]);

  const cells = useMemo(
    () => calendarCells(annee, mois),
    [annee, mois],
  );

  const compteurs = dashboard?.compteurs ?? {
    en_attente: 0,
    en_cours: 0,
    a_venir: 0,
  };

  const changeMonth = (direction: -1 | 1) => {
    const target = new Date(annee, mois - 1 + direction, 1);

    setAnnee(target.getFullYear());
    setMois(target.getMonth() + 1);
  };

  const selectMonth = (value: string) => {
    const [nextAnnee, nextMois] = value.split("-").map(Number);

    setAnnee(nextAnnee);
    setMois(nextMois);
  };

  const goToToday = () => {
    setAnnee(today.getFullYear());
    setMois(today.getMonth() + 1);

    setSelectedDate(
      toIsoDate(
        today.getFullYear(),
        today.getMonth() + 1,
        today.getDate(),
      ),
    );
  };

  const handleApprove = async (
    demandeId: string,
    commentaire: string,
  ) => {
    setBusyId(demandeId);

    try {
      await congesApprouverDemande(demandeId, { commentaire });

      toast.success("Demande approuvée");

      setOpenId(null);

      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur lors de l'approbation");
    } finally {
      setBusyId("");
    }
  };

  const handleReject = async (
    demandeId: string,
    commentaire: string,
  ) => {
    setBusyId(demandeId);

    try {
      await congesRejeterDemande(demandeId, commentaire);

      toast.success("Demande rejetée");

      setOpenId(null);

      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur lors du rejet");
    } finally {
      setBusyId("");
    }
  };

  const handleCancel = async (
    demandeId: string,
    commentaire: string,
  ) => {
    setBusyId(demandeId);

    try {
      await congesAnnulerDemande(demandeId, { commentaire });

      toast.success("Demande annulée");

      setOpenId(null);

      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur lors de l'annulation");
    } finally {
      setBusyId("");
    }
  };

  const handleCloture = async () => {
    setClotureBusy(true);

    try {
      const result = await congesCloturerTermines();

      toast.success(`${result?.clotures ?? 0} congé(s) clôturé(s)`);

      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur lors de la clôture");
    } finally {
      setClotureBusy(false);
    }
  };

  const openEventDemande = (event: CalendrierEvent) => {
    if (!event.demande_id) {
      return;
    }

    const demande = allDemandes.find(
      (item) => String(item.id) === String(event.demande_id),
    );

    if (!demande) {
      toast.error(
        "La demande correspondante n'est pas disponible .",
      );
      return;
    }

    setOpenId(String(demande.id));
  };

  return (
    <div className="relative">
      <SlidePanelLayout.Content
        shift={Boolean(selectedDemande)}
        width={PANEL_WIDTH}
        className="space-y-6 pb-12"
      >
        <section className="relative overflow-hidden panel animate-slide-up">
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              backgroundImage:
                "radial-gradient(rgba(15,14,10,0.07) 1px, transparent 1px)",
              backgroundSize: "14px 14px",
            }}
          />

          <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

          <div className="relative flex flex-wrap items-end justify-between gap-5 px-6 py-6 lg:px-8">
            <div>
              <div className="label-micro mb-3 flex items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5 text-accent-600" />
                Calendrier des congés 
              </div>

              <h2 className="font-display text-4xl leading-[1.04] tracking-tight text-ink-900 md:text-5xl">
                Planning des{" "}
                <span className="relative inline-block">
                  <span className="relative z-10 text-gradient-y">
                    absences
                  </span>

                  <span className="absolute bottom-1 left-0 right-0 -z-0 h-3 rounded-sm bg-accent-200/70" />
                </span>
              </h2>

              <p className="mt-2 max-w-2xl text-sm text-ink-600">
                Les états visibles sont retournés  :
                en attente, approuvé, en cours, terminé, rejeté ou annulé.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={handleCloture}
                disabled={clotureBusy}
                className="btn-outline"
              >
                {clotureBusy ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <CalendarCheck className="h-4 w-4" strokeWidth={2.6} />
                )}
                Clôturer les terminés
              </Button>

              <Button
                onClick={load}
                disabled={loading}
                className="btn-outline"
              >
                {loading ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
                )}
                Actualiser
              </Button>
            </div>
          </div>
        </section>

        {!loading && (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 animate-slide-up">
            <KpiCard
              label="Demandes en attente"
              value={compteurs.en_attente ?? 0}
              sub="à approuver ou rejeter"
              tone="amber"
            />

            <KpiCard
              label="Congés en cours"
              value={compteurs.en_cours ?? 0}
              sub="selon l'état retourné "
              tone="rose"
            />

            <KpiCard
              label="Congés à venir"
              value={compteurs.a_venir ?? 0}
              sub="planifiés "
              tone="emerald"
            />
          </section>
        )}

        <section className="panel p-4 animate-slide-up">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-100 text-accent-700">
              <Layers className="h-3.5 w-3.5" />
            </span>

            <div>
              <div className="label-micro">Demandes</div>
              <div className="text-[11px] text-ink-500">
                Tous les filtres sont transmis.
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Mois affiché">
              <select
                value={`${annee}-${String(mois).padStart(2, "0")}`}
                onChange={(event) => selectMonth(event.target.value)}
                className="input-base"
              >
                {moisOptions.map((item) => (
                  <option
                    key={`${item.annee}-${item.mois}`}
                    value={`${item.annee}-${String(item.mois).padStart(2, "0")}`}
                  >
                    {formatMois(item.annee, item.mois)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Statut de la demande">
              <select
                value={statut}
                onChange={(event) => setStatut(event.target.value)}
                className="input-base"
              >
                {STATUTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Type de congé">
              <select
                value={typeConge}
                onChange={(event) => setTypeConge(event.target.value)}
                className="input-base"
              >
                <option value="">Tous les types</option>

                {types.map((type) => (
                  <option key={type.id ?? type.code} value={type.code}>
                    {type.libelle ?? type.code}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Collaborateur">
              <select
                value={employeId}
                onChange={(event) => setEmployeId(event.target.value)}
                className="input-base"
              >
                <option value="">Tous les collaborateurs</option>

                {employes.map((employe) => (
                  <option key={employe.id} value={String(employe.id)}>
                    {empLabel(employe) || employe.id}
                    {employe.matricule ? ` · ${employe.matricule}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        {loading ? (
          <LoadingBlock label="Chargement du calendrier des congés…" />
        ) : (
          <>
            <section className="overflow-hidden panel animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-200 bg-paper px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-900 text-accent-400 shadow-raise">
                    <CalendarDays className="h-5 w-5" />
                  </div>

                  <div>
                    <div className="label-micro">Vue mensuelle</div>

                    <div className="font-display text-2xl capitalize text-ink-900">
                      {formatMois(annee, mois)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    aria-label="Mois précédent"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition-colors hover:bg-ink-50 focus:outline-none focus:ring-2 focus:ring-accent-400"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={goToToday}
                    className="inline-flex h-10 items-center rounded-md border border-ink-200 bg-white px-3 text-[12px] font-semibold text-ink-700 transition-colors hover:bg-ink-50 focus:outline-none focus:ring-2 focus:ring-accent-400"
                  >
                    Aujourd&apos;hui
                  </button>

                  <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label="Mois suivant"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-700 transition-colors hover:bg-ink-50 focus:outline-none focus:ring-2 focus:ring-accent-400"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-ink-200 bg-ink-50/60 px-5 py-3 text-[11px] font-semibold text-ink-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  En attente
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Approuvé
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                  En cours
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  Rejeté
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                  Terminé / annulé
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-700" />
                  Jour férié
                </span>
              </div>

              <div className="overflow-x-auto">
                <div className="min-w-[860px]">
                  <div className="grid grid-cols-7 border-b border-ink-200 bg-ink-50/80">
                    {JOURS_SEMAINE.map((jour) => (
                      <div
                        key={jour}
                        className="px-3 py-3 text-center text-[10px] font-bold uppercase tracking-[0.13em] text-ink-500"
                      >
                        {jour}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7">
                    {cells.map((jour, index) => {
                      if (!jour) {
                        return (
                          <div
                            key={`empty-${index}`}
                            className="min-h-[142px] border-b border-r border-ink-150 bg-ink-50/35"
                          />
                        );
                      }

                      const date = toIsoDate(annee, mois, jour);
                      const dayEvents = eventsByDate[date] ?? [];
                      const isSelected = date === selectedDate;

                      const isToday =
                        date ===
                        toIsoDate(
                          today.getFullYear(),
                          today.getMonth() + 1,
                          today.getDate(),
                        );

                      return (
                        <button
                          key={date}
                          type="button"
                          onClick={() => setSelectedDate(date)}
                          className={[
                            "group relative min-h-[142px] border-b border-r border-ink-150 p-2.5 text-left transition-all duration-200 focus:z-10 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent-400",
                            isSelected
                              ? "bg-accent-50/80"
                              : "bg-white hover:bg-ink-50/90",
                          ].join(" ")}
                        >
                          {isSelected && (
                            <span className="absolute inset-y-0 left-0 w-[3px] bg-accent-500" />
                          )}

                          <div className="mb-2 flex items-center justify-between">
                            <span
                              className={[
                                "inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 font-mono text-[12px] font-bold transition-colors",
                                isToday
                                  ? "bg-ink-900 text-accent-400 shadow-flat"
                                  : isSelected
                                    ? "bg-accent-200 text-ink-900"
                                    : "text-ink-600 group-hover:bg-ink-100",
                              ].join(" ")}
                            >
                              {jour}
                            </span>

                            {dayEvents.length > 0 && (
                              <span className="font-mono text-[10px] font-semibold text-ink-400">
                                {dayEvents.length}
                              </span>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            {dayEvents.slice(0, 3).map((event, eventIndex) => {
                              const style = eventStyle(event);
                              const eventStatut = getStatutAffichage(event);

                              return (
                                <div
                                  key={`${event.type}-${event.demande_id ?? event.titre}-${eventIndex}`}
                                  className="truncate rounded-md border px-1.5 py-1 text-[10px] font-semibold shadow-flat"
                                  style={{
                                    background: style.background,
                                    borderColor: style.border,
                                    color: style.color,
                                  }}
                                  title={
                                    event.type === "ferie"
                                      ? event.titre
                                      : `${event.titre} · ${libelleStatut(
                                          eventStatut,
                                        )}`
                                  }
                                >
                                  <span
                                    className="mr-1 inline-block h-1.5 w-1.5 rounded-full"
                                    style={{ background: style.dot }}
                                  />

                                  {event.titre}

                                  {event.type === "conge" && eventStatut && (
                                    <span className="ml-1 opacity-75">
                                      · {libelleStatut(eventStatut)}
                                    </span>
                                  )}
                                </div>
                              );
                            })}

                            {dayEvents.length > 3 && (
                              <div className="px-1 text-[10px] font-semibold text-ink-500">
                                + {dayEvents.length - 3} autre(s)
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
              <DemandesQueue
                demandes={demandes}
                empMap={empMap}
                typeMap={typeMap}
                annee={annee}
                mois={mois}
                onOpen={(demandeId) => setOpenId(demandeId)}
              />

              <SelectedDayPanel
                date={selectedDate}
                events={eventsForSelectedDate}
                onOpenDemande={openEventDemande}
              />
            </section>
          </>
        )}
      </SlidePanelLayout.Content>

      <SlidePanelLayout
        open={Boolean(selectedDemande)}
        onClose={() => setOpenId(null)}
        width={PANEL_WIDTH}
        zIndex={50}
        className="border-l border-ink-200 bg-paper"
      >
        {selectedDemande && (
          <DemandePanel
            demande={selectedDemande}
            emp={empMap[String(selectedDemande.employe_id)]}
            type={typeMap[selectedDemande.type_conge_code]}
            busy={busyId === String(selectedDemande.id)}
            onClose={() => setOpenId(null)}
            onApprove={(commentaire) =>
              handleApprove(String(selectedDemande.id), commentaire)
            }
            onReject={(commentaire) =>
              handleReject(String(selectedDemande.id), commentaire)
            }
            onCancel={(commentaire) =>
              handleCancel(String(selectedDemande.id), commentaire)
            }
          />
        )}
      </SlidePanelLayout>
    </div>
  );
}

function DemandesQueue({
  demandes,
  empMap,
  typeMap,
  annee,
  mois,
  onOpen,
}: {
  demandes: any[];
  empMap: Record<string, any>;
  typeMap: Record<string, any>;
  annee: number;
  mois: number;
  onOpen: (demandeId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section className="overflow-hidden panel animate-slide-up">
      <div className="flex items-center justify-between border-b border-ink-200 bg-paper px-5 py-4">
        <div>
          <div className="label-micro flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-accent-600" />
            Demandes de congé
          </div>

          <p className="mt-1 text-[11px] text-ink-500">
            Résultats retournés  pour{" "}
            {formatMois(annee, mois)}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          className="inline-flex items-center gap-2 rounded-md border border-ink-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-bold text-ink-600 shadow-flat transition-colors hover:bg-ink-50"
          aria-expanded={isOpen}
        >
          {demandes.length}
          <ChevronRight
            className={[
              "h-3.5 w-3.5 transition-transform",
              isOpen ? "rotate-90" : "",
            ].join(" ")}
          />
        </button>
      </div>

      {isOpen && (
        <>
          {demandes.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-ink-200 bg-ink-50 text-ink-400">
                <CalendarCheck className="h-6 w-6" />
              </div>

              <h3 className="mt-4 font-display text-xl text-ink-900">
                Aucune demande
              </h3>

              <p className="mt-1 max-w-sm text-sm text-ink-500">
                Aucune demande pour cette période et
                ces filtres.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-ink-150">
              {demandes.map((demande) => {
                const employe = empMap[String(demande.employe_id)];
                const type = typeMap[demande.type_conge_code];

                return (
                  <button
                    key={demande.id}
                    type="button"
                    onClick={() => onOpen(String(demande.id))}
                    className="group flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-ink-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent-400"
                  >
                    {employe ? (
                      <Avatar emp={employe} />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-ink-200 bg-ink-100 font-mono text-[11px] font-bold text-ink-600">
                        ?
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink-900">
                          {employe ? empLabel(employe) : demande.employe_id}
                        </span>

                        <StatutCongeBadge statut={demande.statut} />

                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-500">
                        <span className="inline-flex items-center gap-1">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              background: type?.couleur ?? "#F5C518",
                            }}
                          />

                          {type?.libelle ??
                            demande.type_conge_libelle ??
                            demande.type_conge_code}
                        </span>

                        <span className="font-mono">
                          {demande.date_debut} → {demande.date_fin}
                        </span>

                        <span className="font-mono">
                          {fmtJours(demande.nb_jours_ouvres)}
                        </span>
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}



function SelectedDayPanel({
  date,
  events,
  onOpenDemande,
}: {
  date: string;
  events: CalendrierEvent[];
  onOpenDemande: (event: CalendrierEvent) => void;
}) {
  return (
    <aside className="h-fit overflow-hidden panel animate-slide-up">
      <div className="border-b border-ink-200 bg-paper px-5 py-4">
        <div className="label-micro flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-accent-600" />
          Événements du jour
        </div>

        <div className="mt-1 font-display text-xl capitalize text-ink-900">
          {formatDateLongue(date)}
        </div>
      </div>

      {events.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-ink-200 bg-ink-50 text-ink-400">
            <CalendarRange className="h-5 w-5" />
          </div>

          <p className="mt-3 text-sm font-semibold text-ink-700">
            Aucun événement
          </p>

          <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
            Aucun congé ni jour férié à cette date.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-ink-150">
          {events.map((event, index) => {
            const style = eventStyle(event);
            const isDemande = Boolean(event.demande_id);
            const statut = getStatutAffichage(event);

            return (
              <button
                key={`${event.type}-${event.demande_id ?? event.titre}-${index}`}
                type="button"
                onClick={() => onOpenDemande(event)}
                disabled={!isDemande}
                className={[
                  "flex w-full items-start gap-3 px-5 py-4 text-left",
                  isDemande
                    ? "transition-colors hover:bg-ink-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent-400"
                    : "cursor-default",
                ].join(" ")}
              >
                <div
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    background: style.background,
                    borderColor: style.border,
                    color: style.color,
                  }}
                >
                  {event.type === "ferie" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Palmtree className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {event.type === "ferie" ? (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
                        Jour férié
                      </span>
                    ) : (
                      <CalendarStatusBadge statut={statut} />
                    )}
                  </div>

                  <div className="mt-1 text-sm font-semibold text-ink-900">
                    {event.titre}
                  </div>

                  {event.employe_nom && (
                    <div className="mt-1 text-[11px] text-ink-500">
                      {event.employe_nom}
                    </div>
                  )}
                </div>

                {isDemande && (
                  <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-ink-400" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
function StatutCongeBadge({
  statut,
}: {
  statut?: string;
}) {
  const configs: Record<
    string,
    {
      label: string;
      className: string;
    }
  > = {
    en_attente: {
      label: "En attente",
      className: "border-amber-300 bg-amber-50 text-amber-700",
    },
    approuve: {
      label: "Approuvé",
      className: "border-emerald-300 bg-emerald-50 text-emerald-700",
    },
    en_cours: {
      label: "En cours",
      className: "border-blue-300 bg-blue-50 text-blue-700",
    },
    termine: {
      label: "Terminé",
      className: "border-slate-300 bg-slate-50 text-slate-600",
    },
    rejete: {
      label: "Rejeté",
      className: "border-rose-300 bg-rose-50 text-rose-700",
    },
    annule: {
      label: "Annulé",
      className: "border-stone-300 bg-stone-50 text-stone-600",
    },
  };

  const config = configs[statut ?? ""] ?? {
    label: statut ?? "Non renseigné",
    className: "border-ink-200 bg-ink-50 text-ink-600",
  };

  return (
    <span
      className={[
        "inline-flex h-6 items-center rounded-md border px-2 text-[11px] font-semibold",
        config.className,
      ].join(" ")}
    >
      {config.label}
    </span>
  );
}
function DemandePanel({
  demande,
  emp,
  type,
  busy,
  onClose,
  onApprove,
  onReject,
  onCancel,
}: {
  demande: any;
  emp: any;
  type: any;
  busy: boolean;
  onClose: () => void;
  onApprove: (commentaire: string) => void;
  onReject: (commentaire: string) => void;
  onCancel: (commentaire: string) => void;
}) {
  const [commentaire, setCommentaire] = useState(
    demande.commentaire ?? demande.motif_rejet ?? "",
  );

  const couleur = type?.couleur ?? "#F5C518";
  const enAttente = demande.statut === "en_attente";

  return (
    <>
      <PanelHeader
        icon={CalendarCheck}
        title={emp ? empLabel(emp) : demande.employe_id}
        subtitle={
          type?.libelle ??
          demande.type_conge_libelle ??
          demande.type_conge_code
        }
        onClose={onClose}
      />

      <div className="space-y-5 overflow-y-auto p-5">
        <section className="overflow-hidden panel">
          <div className="h-1" style={{ background: couleur }} />

          <div className="p-4">
            <DetailRow label="Statut">
              <StatutCongeBadge statut={demande.statut} />

            </DetailRow>

            <DetailRow label="Type de congé">
              <span className="text-sm font-semibold text-ink-900">
                {type?.libelle ??
                  demande.type_conge_libelle ??
                  demande.type_conge_code}
              </span>
            </DetailRow>

            <DetailRow label="Date de début">
              <span className="font-mono text-[12px] text-ink-900">
                {demande.date_debut}
              </span>
            </DetailRow>

            <DetailRow label="Date de fin">
              <span className="font-mono text-[12px] text-ink-900">
                {demande.date_fin}
              </span>
            </DetailRow>

            <DetailRow label="Jours ouvrés">
              <span className="font-mono text-[12px] font-semibold text-ink-900">
                {fmtJours(demande.nb_jours_ouvres)}
              </span>
            </DetailRow>

            {demande.demi_journee_debut && (
              <DetailRow label="Début">
                <span className="text-[12px] font-semibold text-ink-700">
                  Demi-journée
                </span>
              </DetailRow>
            )}

            {demande.demi_journee_fin && (
              <DetailRow label="Fin">
                <span className="text-[12px] font-semibold text-ink-700">
                  Demi-journée
                </span>
              </DetailRow>
            )}

            {demande.motif && (
              <div className="pt-4">
                <p className="label-micro mb-1">Motif déclaré</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
                  {demande.motif}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="panel p-4">
          <div className="label-micro mb-3 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-accent-600" />
            Réponse RH
          </div>

          <textarea
            value={commentaire}
            onChange={(event) => setCommentaire(event.target.value)}
            rows={4}
            placeholder="Commentaire transmis à l'employé…"
            className="input-base h-auto resize-none py-2.5 leading-relaxed"
          />

          <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
            Infos: votre configurateur de conge reste la seule source de vérité pour les règles de
            traitement et les champs requis.
          </p>
        </section>

        {enAttente ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => onApprove(commentaire)}
              disabled={busy}
              className="btn-accent"
            >
              {busy ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" strokeWidth={2.6} />
              )}
              Approuver
            </Button>

            <Button
              onClick={() => onReject(commentaire)}
              disabled={busy}
              className="btn-outline"
            >
              <XCircle className="h-4 w-4" strokeWidth={2.6} />
              Rejeter
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => onCancel(commentaire)}
            disabled={busy}
            className="btn-outline w-full"
          >
            {busy ? (
              <Spinner className="h-4 w-4" />
            ) : (
              <Ban className="h-4 w-4" strokeWidth={2.6} />
            )}
            Annuler la demande
          </Button>
        )}
      </div>
    </>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   GESTION CONGÉ
════════════════════════════════════════════════════════════════════════ */

type GestionTab = "soldes" | "params" ;

const GESTION_TABS: {
  key: GestionTab;
  label: string;
  icon: React.ElementType;
}[] = [
  { key: "soldes", label: "Soldes", icon: Wallet },
  { key: "params", label: "Paramètres congé", icon: Settings2 },
];

function GestionView() {
  const [tab, setTab] = useState<GestionTab>("soldes");

  return (
    <div className="space-y-6">
      <section className="panel p-3 animate-slide-up">
        <div className="inline-flex flex-wrap items-center rounded-lg border-2 border-ink-200 bg-white p-1 shadow-flat">
          {GESTION_TABS.map((item) => {
            const active = tab === item.key;
            const Icon = item.icon;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={[
                  "inline-flex h-9 items-center gap-2 rounded-md px-4 text-[12px] font-semibold transition-all",
                  active
                    ? "scale-[1.02] text-white"
                    : "text-ink-700 hover:bg-ink-50",
                ].join(" ")}
                style={
                  active
                    ? {
                        background:
                          "linear-gradient(180deg, #2F2D24 0%, #0F0E0A 100%)",
                        boxShadow: "0 1px 0 0 rgb(15 14 10 / 0.5)",
                      }
                    : undefined
                }
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {tab === "soldes" && <SoldesView />}
      {tab === "params" && <TypesView />}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   SOLDES
════════════════════════════════════════════════════════════════════════ */

function SoldesView() {
  const currentYear = new Date().getFullYear();

  const years = useMemo(
    () => [currentYear + 1, currentYear, currentYear - 1, currentYear - 2],
    [currentYear],
  );

  const [annee, setAnnee] = useState(currentYear);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<SoldeGlobalEmploye[]>([]);
  const [employes, setEmployes] = useState<any[]>([]);
  const [openEmployeeId, setOpenEmployeeId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const [soldesResult, employesResult] = await Promise.all([
        congesSoldesGlobal(annee),
        getEmployes(true),
      ]);

      setRows(Array.isArray(soldesResult) ? soldesResult : []);
      setEmployes(Array.isArray(employesResult) ? employesResult : []);
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur de chargement");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [annee]);

  useEffect(() => {
    load();
  }, [load]);

  const empMap = useMemo(() => toEmployeeMap(employes), [employes]);

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();

    if (!needle) return rows;

    return rows.filter((row) => {
      const employee = empMap[String(row.employe_id)];

      return [row.nom ?? "", empLabel(employee), employee?.matricule ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [rows, search, empMap]);

  const selectedEmployee = openEmployeeId ? empMap[openEmployeeId] : null;

  return (
    <div className="relative">
      <SlidePanelLayout.Content
        shift={Boolean(openEmployeeId)}
        width={PANEL_WIDTH}
        className="space-y-4 pb-10"
      >
        <section className="panel flex flex-wrap items-end justify-between gap-3 p-4 animate-slide-up">
          <div className="label-micro flex items-center gap-1.5">
            <Users className="h-3 w-3 text-accent-600" />
            Soldes de tous les collaborateurs
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un employé…"
              className="w-[220px]"
            />

            <Field label="Année" className="w-[140px]">
              <select
                value={annee}
                onChange={(event) => setAnnee(Number(event.target.value))}
                className="input-base"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </Field>

            <Button onClick={load} disabled={loading} className="btn-outline">
              {loading ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
              )}
              Actualiser
            </Button>
          </div>
        </section>

        {loading ? (
          <LoadingBlock label="Chargement des soldes…" />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Aucun solde"
            text="Aucun solde disponible pour cette année."
          />
        ) : (
          <section className="panel overflow-hidden animate-slide-up">
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Employé</th>
                    <th>Droits</th>
                    <th>Pris</th>
                    <th>Disponible</th>
                    <th className="text-right">Détail</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((row) => {
                    const employee = empMap[String(row.employe_id)];

                    return (
                      <tr key={row.employe_id} className="hover:bg-ink-50">
                        <td className="font-medium">
                          <div className="flex items-center gap-2.5">
                            {employee && <Avatar emp={employee} />}

                            <div>
                              <div className="text-ink-900">
                                {row.nom || empLabel(employee)}
                              </div>

                              {employee?.matricule && (
                                <div className="font-mono text-[10px] text-ink-500">
                                  {employee.matricule}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="font-mono text-[12px]">
                          {fmtJours(row.droits)}
                        </td>

                        <td className="font-mono text-[12px] text-rose-700">
                          {fmtJours(row.pris)}
                        </td>

                        <td className="font-mono text-[12px] font-semibold text-emerald-700">
                          {fmtJours(row.solde_disponible)}
                        </td>

                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenEmployeeId(String(row.employe_id))
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-ink-200 bg-white px-2.5 text-[11px] font-semibold text-ink-700 transition-colors hover:bg-ink-50"
                          >
                            <Wallet className="h-3.5 w-3.5" />
                            Voir
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </SlidePanelLayout.Content>

      <SlidePanelLayout
        open={Boolean(openEmployeeId)}
        onClose={() => setOpenEmployeeId(null)}
        width={PANEL_WIDTH}
        zIndex={50}
        className="border-l border-ink-200"
      >
        {openEmployeeId && (
          <SoldeSlideContent
            employeId={openEmployeeId}
            employe={selectedEmployee}
            annee={annee}
            onClose={() => setOpenEmployeeId(null)}
            onUpdated={load}
          />
        )}
      </SlidePanelLayout>
    </div>
  );
}

function SoldeSlideContent({
  employeId,
  employe,
  annee,
  onClose,
  onUpdated,
}: {
  employeId: string;
  employe: any;
  annee: number;
  onClose: () => void;
  onUpdated: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [adjType, setAdjType] = useState("ANNUEL");
  const [adjJours, setAdjJours] = useState("");
  const [adjMotif, setAdjMotif] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const result = await congesGetSolde(employeId, annee);

      setDetail(result);

      const codes = Object.keys(result?.soldes ?? {});

      if (codes.length > 0 && !codes.includes(adjType)) {
        setAdjType(codes[0]);
      }
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur de chargement");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [adjType, annee, employeId]);

  useEffect(() => {
    load();
  }, [load]);

  const soldes: Record<string, any> = detail?.soldes ?? {};
  const codes = Object.keys(soldes);
  const historique: any[] = detail?.historique ?? [];

  const ajuster = async () => {
    const nombre = Number(adjJours);

    if (!adjJours || Number.isNaN(nombre)) {
      toast.error("Nombre de jours invalide");
      return;
    }

    if (!adjMotif.trim()) {
      toast.error("Motif obligatoire");
      return;
    }

    setSaving(true);

    try {
      const body: AjustementSoldeBody = {
        nb_jours: nombre,
        type_conge_code: adjType,
        motif: adjMotif.trim(),
        annee,
      };

      await congesAjusterSolde(employeId, body);

      toast.success("Solde ajusté");
      setAdjJours("");
      setAdjMotif("");

      await Promise.all([load(), onUpdated()]);
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur lors de l'ajustement");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PanelHeader
        icon={Wallet}
        title={employe ? empLabel(employe) : employeId}
        subtitle={`Soldes et historique · ${annee}`}
        onClose={onClose}
      />

      {loading ? (
        <div className="p-5">
          <LoadingBlock label="Chargement du solde…" />
        </div>
      ) : !detail ? (
        <div className="p-5">
          <EmptyState
            icon={Wallet}
            title="Aucune donnée"
            text="Aucun solde disponible pour cette année."
          />
        </div>
      ) : (
        <div className="space-y-5 p-5">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {codes.map((code) => {
              const solde = soldes[code];

              return (
                <article key={code} className="panel overflow-hidden">
                  <div
                    className="h-1"
                    style={{ background: solde.couleur ?? "#F5C518" }}
                  />

                  <div className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="label-micro">
                        {solde.libelle ?? code}
                      </span>

                      <span className="font-mono text-[10px] text-ink-500">
                        {code}
                      </span>
                    </div>

                    <div className="mt-2 font-display text-3xl leading-none text-ink-900">
                      {fmtJours(solde.solde_disponible)}
                    </div>

                    <div className="mt-1 text-[11px] text-ink-500">
                      disponible · {solde.mode_acquisition ?? "—"}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <SoldeStat
                        label="Droits"
                        value={fmtJours(solde.droits_ouverts)}
                      />
                      <SoldeStat
                        label="Acquis"
                        value={fmtJours(solde.acquis_cumul)}
                      />
                      <SoldeStat
                        label="Pris"
                        value={fmtJours(solde.pris_cumul)}
                      />
                      <SoldeStat
                        label="Réservé"
                        value={fmtJours(solde.reserve)}
                      />
                      <SoldeStat
                        label="Reporté"
                        value={fmtJours(solde.reporte)}
                      />
                      <SoldeStat
                        label="Ajust."
                        value={fmtJours(solde.ajustements)}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="panel p-4">
            <div className="label-micro mb-4 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-accent-600" />
              Ajustement RH
            </div>

            {codes.length === 0 ? (
              <p className="text-sm text-ink-500">
                Aucun solde à ajuster pour cette année.
              </p>
            ) : (
              <div className="space-y-3">
                <Field label="Type de congé">
                  <select
                    value={adjType}
                    onChange={(event) => setAdjType(event.target.value)}
                    className="input-base"
                  >
                    {codes.map((code) => (
                      <option key={code} value={code}>
                        {soldes[code]?.libelle ?? code}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Jours (+ crédit / − débit)">
                  <Input
                    type="number"
                    step="0.5"
                    value={adjJours}
                    onChange={(event) => setAdjJours(event.target.value)}
                    placeholder="Ex : 2 ou -1.5"
                  />
                </Field>

                <Field label="Motif *">
                  <Input
                    value={adjMotif}
                    onChange={(event) => setAdjMotif(event.target.value)}
                    placeholder="Raison de l'ajustement"
                  />
                </Field>

                <Button
                  onClick={ajuster}
                  disabled={saving}
                  className="btn-accent w-full"
                >
                  {saving ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <Wallet className="h-4 w-4" strokeWidth={2.6} />
                  )}
                  Appliquer l'ajustement
                </Button>
              </div>
            )}
          </section>

          <section className="panel overflow-hidden">
            <div className="flex items-center gap-1.5 border-b border-ink-200 px-4 py-3">
              <History className="h-3 w-3 text-accent-600" />
              <span className="label-micro">Historique des mouvements</span>
            </div>

            {historique.length === 0 ? (
              <div className="py-8 text-center text-sm text-ink-500">
                Aucun mouvement.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Congé</th>
                      <th>Jours</th>
                      <th>Avant</th>
                      <th>Après</th>
                    </tr>
                  </thead>

                  <tbody>
                    {historique.map((mouvement, index) => (
                      <tr key={`${mouvement.date}-${index}`}>
                        <td className="font-mono text-[11px]">
                          {(mouvement.date ?? "").slice(0, 10)}
                        </td>
                        <td className="text-[12px]">{mouvement.type}</td>
                        <td className="font-mono text-[11px]">
                          {mouvement.code_conge}
                        </td>
                        <td
                          className={[
                            "font-mono text-[12px] font-semibold",
                            Number(mouvement.nb_jours) < 0
                              ? "text-rose-700"
                              : "text-emerald-700",
                          ].join(" ")}
                        >
                          {Number(mouvement.nb_jours) > 0 ? "+" : ""}
                          {mouvement.nb_jours}
                        </td>
                        <td className="font-mono text-[11px]">
                          {fmtJours(mouvement.solde_avant)}
                        </td>
                        <td className="font-mono text-[11px]">
                          {fmtJours(mouvement.solde_apres)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

/* ════════════════════════════════════════════════════════════════════════
   TYPES DE CONGÉ
════════════════════════════════════════════════════════════════════════ */

const TYPE_DEFAUT: TypeCongeBody = {
  code: "",
  libelle: "",
  description: "",
  couleur: "#3B82F6",
  mode_acquisition: "mensuel",
  taux_mensuel: 2.5,
  droits_annuels: 30,
  plafond_cumul: null,
  report_annee_suivante: true,
  plafond_report: null,
  deductible_salaire: false,
  impact_paie: "conge_paye",
  solde_requis: true,
  delai_preavis_jours: 0,
  duree_min_jours: 0.5,
  duree_max_jours: null,
  justificatif_requis: false,
  justificatif_libelle: "",
  anciennete_min_mois: 0,
  approbation_requise: true,
  auto_approuver: false,
  ordre_affichage: 10,
};

function TypesView() {
  const [loading, setLoading] = useState(false);
  const [types, setTypes] = useState<any[]>([]);
  const [seedBusy, setSeedBusy] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TypeCongeBody>(TYPE_DEFAUT);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const result = await congesListTypes(false);
      setTypes(Array.isArray(result) ? result : []);
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur de chargement");
      setTypes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setValue = (key: keyof TypeCongeBody, value: any) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditingId("");
    setForm(TYPE_DEFAUT);
  };

  const openEdit = (type: any) => {
    setEditingId(type.id);

    setForm({
      code: type.code ?? "",
      libelle: type.libelle ?? "",
      description: type.description ?? "",
      couleur: type.couleur ?? "#3B82F6",
      mode_acquisition: type.mode_acquisition ?? "mensuel",
      taux_mensuel: type.taux_mensuel ?? 0,
      droits_annuels: type.droits_annuels ?? 0,
      plafond_cumul: type.plafond_cumul ?? null,
      report_annee_suivante: type.report_annee_suivante ?? false,
      plafond_report: type.plafond_report ?? null,
      deductible_salaire: type.deductible_salaire ?? false,
      impact_paie: type.impact_paie ?? "conge_paye",
      solde_requis: type.solde_requis ?? false,
      delai_preavis_jours: type.delai_preavis_jours ?? 0,
      duree_min_jours: type.duree_min_jours ?? 0.5,
      duree_max_jours: type.duree_max_jours ?? null,
      justificatif_requis: type.justificatif_requis ?? false,
      justificatif_libelle: type.justificatif_libelle ?? "",
      anciennete_min_mois: type.anciennete_min_mois ?? 0,
      approbation_requise: type.approbation_requise ?? true,
      auto_approuver: type.auto_approuver ?? false,
      ordre_affichage: type.ordre_affichage ?? 10,
    });
  };

  const cancel = () => {
    setEditingId(null);
    setForm(TYPE_DEFAUT);
  };

  const seed = async () => {
    setSeedBusy(true);

    try {
      await congesSeedTypes();
      toast.success("Types légaux sénégalais initialisés");
      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur");
    } finally {
      setSeedBusy(false);
    }
  };

  const save = async () => {
    if (!form.code.trim()) {
      toast.error("Code obligatoire");
      return;
    }

    if (!form.libelle.trim()) {
      toast.error("Libellé obligatoire");
      return;
    }

    setSaving(true);

    try {
      const body: TypeCongeBody = {
        ...form,
        code: form.code.trim(),
        libelle: form.libelle.trim(),
      };

      if (editingId) {
        await congesUpdateType(editingId, body);
        toast.success("Type mis à jour");
      } else {
        await congesCreateType(body);
        toast.success("Type créé");
      }

      cancel();
      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (type: any) => {
    if (!window.confirm(`Supprimer / archiver le type « ${type.libelle} » ?`)) {
      return;
    }

    setBusyId(type.id);

    try {
      await congesDeleteType(type.id);
      toast.success("Type supprimé");
      await load();
    } catch (error: any) {
      toast.error(error?.message ?? "Erreur");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section className="space-y-4 lg:col-span-3 animate-slide-up">
        <div className="panel flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="label-micro flex items-center gap-1.5">
            <Tag className="h-3 w-3 text-accent-600" />
            Types de congé configurés
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={openCreate} className="btn-accent">
              <PlusCircle className="h-4 w-4" strokeWidth={2.6} />
              Nouveau type
            </Button>

            <Button onClick={seed} disabled={seedBusy} className="btn-outline">
              {seedBusy ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" strokeWidth={2.6} />
              )}
              Référentiel légal
            </Button>

            <Button onClick={load} disabled={loading} className="btn-outline">
              {loading ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
              )}
              Actualiser
            </Button>
          </div>
        </div>

        {loading ? (
          <LoadingBlock label="Chargement des types…" />
        ) : types.length === 0 ? (
          <EmptyState
            icon={Settings2}
            title="Aucun type de congé"
            text="Créez un type ou initialisez le référentiel légal."
          />
        ) : (
          <div className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Acquisition</th>
                    <th>Droits/an</th>
                    <th>Impact paie</th>
                    <th>État</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {types.map((type) => (
                    <tr key={type.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full border border-ink-200"
                            style={{ background: type.couleur ?? "#F5C518" }}
                          />

                          <div>
                            <div className="font-medium text-ink-900">
                              {type.libelle}
                            </div>

                            <div className="font-mono text-[10px] text-ink-500">
                              {type.code}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="text-[12px]">
                        {type.mode_acquisition ?? "—"}
                      </td>

                      <td className="font-mono text-[12px]">
                        {fmtJours(type.droits_annuels)}
                      </td>

                      <td className="text-[12px]">
                        {type.impact_paie ?? "—"}
                      </td>

                      <td>
                        <span
                          className={[
                            "inline-flex h-6 items-center rounded-md border px-2 text-[11px] font-semibold",
                            type.actif
                              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                              : "border-ink-200 bg-ink-50 text-ink-500",
                          ].join(" ")}
                        >
                          {type.actif ? "Actif" : "Archivé"}
                        </span>
                      </td>

                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(type)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-ink-200 bg-white px-2 text-[11px] font-semibold text-ink-700 hover:bg-ink-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Éditer
                          </button>

                          <button
                            type="button"
                            onClick={() => remove(type)}
                            disabled={busyId === type.id}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <aside className="lg:col-span-2 animate-slide-up">
        {editingId === null ? (
          <div className="panel p-6 text-center text-sm text-ink-500">
            Sélectionnez « Éditer » sur un type ou créez un nouveau type.
          </div>
        ) : (
          <TypeCongeForm
            form={form}
            editing={Boolean(editingId)}
            saving={saving}
            onChange={setValue}
            onSave={save}
            onCancel={cancel}
          />
        )}
      </aside>
    </div>
  );
}

function TypeCongeForm({
  form,
  editing,
  saving,
  onChange,
  onSave,
  onCancel,
}: {
  form: TypeCongeBody;
  editing: boolean;
  saving: boolean;
  onChange: (key: keyof TypeCongeBody, value: any) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const checkboxRows: [keyof TypeCongeBody, string][] = [
    ["solde_requis", "Vérifier le solde avant approbation"],
    ["report_annee_suivante", "Report sur l'année suivante"],
    ["deductible_salaire", "Déductible du salaire"],
    ["justificatif_requis", "Justificatif requis"],
    ["approbation_requise", "Approbation requise"],
    ["auto_approuver", "Approbation automatique"],
  ];

  return (
    <div className="panel space-y-3 p-4">
      <div className="flex items-center justify-between">
        <div className="label-micro flex items-center gap-1.5">
          <Settings2 className="h-3 w-3 text-accent-600" />
          {editing ? "Modifier le type" : "Nouveau type"}
        </div>

        <button
          type="button"
          onClick={onCancel}
          aria-label="Fermer"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-600 hover:bg-ink-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Code *">
          <Input
            value={form.code}
            disabled={editing}
            onChange={(event) =>
              onChange("code", event.target.value.toUpperCase())
            }
            placeholder="Ex : RTT"
          />
        </Field>

        <Field label="Couleur">
          <input
            type="color"
            value={form.couleur ?? "#3B82F6"}
            onChange={(event) => onChange("couleur", event.target.value)}
            className="h-10 w-full cursor-pointer rounded-md border-2 border-ink-200 bg-white px-1"
          />
        </Field>
      </div>

      <Field label="Libellé *">
        <Input
          value={form.libelle}
          onChange={(event) => onChange("libelle", event.target.value)}
          placeholder="Ex : Congé annuel payé"
        />
      </Field>

      <Field label="Description">
        <Input
          value={form.description ?? ""}
          onChange={(event) => onChange("description", event.target.value)}
          placeholder="Optionnel"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Mode d'acquisition">
          <select
            value={form.mode_acquisition}
            onChange={(event) =>
              onChange("mode_acquisition", event.target.value)
            }
            className="input-base"
          >
            {MODES_ACQUISITION.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Impact paie">
          <select
            value={form.impact_paie}
            onChange={(event) => onChange("impact_paie", event.target.value)}
            className="input-base"
          >
            {IMPACTS_PAIE.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Taux mensuel (j)">
          <Input
            type="number"
            step="0.1"
            value={form.taux_mensuel ?? 0}
            onChange={(event) =>
              onChange("taux_mensuel", Number(event.target.value))
            }
          />
        </Field>

        <Field label="Droits annuels (j)">
          <Input
            type="number"
            step="0.5"
            value={form.droits_annuels ?? 0}
            onChange={(event) =>
              onChange("droits_annuels", Number(event.target.value))
            }
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Plafond cumul (j)">
          <Input
            type="number"
            step="0.5"
            value={form.plafond_cumul ?? ""}
            onChange={(event) =>
              onChange(
                "plafond_cumul",
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            placeholder="Illimité"
          />
        </Field>

        <Field label="Plafond report (j)">
          <Input
            type="number"
            step="0.5"
            value={form.plafond_report ?? ""}
            onChange={(event) =>
              onChange(
                "plafond_report",
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            placeholder="Illimité"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Durée min (j)">
          <Input
            type="number"
            step="0.5"
            value={form.duree_min_jours ?? 0}
            onChange={(event) =>
              onChange("duree_min_jours", Number(event.target.value))
            }
          />
        </Field>

        <Field label="Durée max (j)">
          <Input
            type="number"
            step="0.5"
            value={form.duree_max_jours ?? ""}
            onChange={(event) =>
              onChange(
                "duree_max_jours",
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            placeholder="Illimité"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Préavis (jours)">
          <Input
            type="number"
            value={form.delai_preavis_jours ?? 0}
            onChange={(event) =>
              onChange("delai_preavis_jours", Number(event.target.value))
            }
          />
        </Field>

        <Field label="Ancienneté min (mois)">
          <Input
            type="number"
            value={form.anciennete_min_mois ?? 0}
            onChange={(event) =>
              onChange("anciennete_min_mois", Number(event.target.value))
            }
          />
        </Field>
      </div>

      <Field label="Ordre d'affichage">
        <Input
          type="number"
          value={form.ordre_affichage ?? 10}
          onChange={(event) =>
            onChange("ordre_affichage", Number(event.target.value))
          }
        />
      </Field>

      {form.justificatif_requis && (
        <Field label="Libellé du justificatif">
          <Input
            value={form.justificatif_libelle ?? ""}
            onChange={(event) =>
              onChange("justificatif_libelle", event.target.value)
            }
            placeholder="Ex : Certificat médical"
          />
        </Field>
      )}

      <div className="grid gap-2 pt-1">
        {checkboxRows.map(([key, label]) => (
          <label
            key={String(key)}
            className="inline-flex items-center gap-2 text-[12px] text-ink-700"
          >
            <input
              type="checkbox"
              checked={Boolean(form[key])}
              onChange={(event) => onChange(key, event.target.checked)}
              className="accent-accent-500"
            />
            {label}
          </label>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <Button
          onClick={onSave}
          disabled={saving}
          className="btn-accent flex-1"
        >
          {saving ? (
            <Spinner className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" strokeWidth={2.6} />
          )}
          Enregistrer
        </Button>

        <Button onClick={onCancel} className="btn-outline">
          Annuler
        </Button>
      </div>
    </div>
  );
}
/* ════════════════════════════════════════════════════════════════════════
   HELPERS CALENDRIER — PRÉSENTATION UNIQUEMENT

   Les états et les demandes sont fournis .
════════════════════════════════════════════════════════════════════════ */

type StatutConge =
  | "en_attente"
  | "approuve"
  | "en_cours"
  | "termine"
  | "rejete"
  | "annule";

function getStatutAffichage(event: CalendrierEvent): StatutConge | undefined {
  return (event.etat_affichage ?? event.statut) as StatutConge | undefined;
}

function libelleStatut(statut?: string) {
  const labels: Record<string, string> = {
    en_attente: "En attente",
    approuve: "Approuvé",
    en_cours: "En cours",
    termine: "Terminé",
    rejete: "Rejeté",
    annule: "Annulé",
  };

  return labels[statut ?? ""] ?? "Non renseigné";
}

function statutStyle(statut?: string) {
  const styles: Record<
    string,
    {
      background: string;
      border: string;
      color: string;
      dot: string;
    }
  > = {
    en_attente: {
      background: "#FFF4D6",
      border: "#F2B84B",
      color: "#8A5900",
      dot: "#F59E0B",
    },
    approuve: {
      background: "#ECFDF5",
      border: "#6EE7B7",
      color: "#047857",
      dot: "#10B981",
    },
    en_cours: {
      background: "#EFF6FF",
      border: "#93C5FD",
      color: "#1D4ED8",
      dot: "#3B82F6",
    },
    termine: {
      background: "#F8FAFC",
      border: "#CBD5E1",
      color: "#475569",
      dot: "#64748B",
    },
    rejete: {
      background: "#FFF1F2",
      border: "#FDA4AF",
      color: "#BE123C",
      dot: "#F43F5E",
    },
    annule: {
      background: "#F5F5F4",
      border: "#D6D3D1",
      color: "#57534E",
      dot: "#78716C",
    },
  };

  return (
    styles[statut ?? ""] ?? {
      background: "#F8FAFC",
      border: "#CBD5E1",
      color: "#475569",
      dot: "#64748B",
    }
  );
}

function eventStyle(event: CalendrierEvent) {
  if (event.type === "ferie") {
    return {
      background: "#FFF4D6",
      border: "#F2B84B",
      color: "#8A5900",
      dot: "#F59E0B",
    };
  }

  // Le statut affiché vient exclusivement de etat_affichage / statut backend.
  return statutStyle(getStatutAffichage(event));
}

function getBornesMois(annee: number, mois: number) {
  const dernierJour = new Date(annee, mois, 0).getDate();

  return {
    du: toIsoDate(annee, mois, 1),
    au: toIsoDate(annee, mois, dernierJour),
  };
}

function getMoisDropdown() {
  const aujourdHui = new Date();
  const result: Array<{ annee: number; mois: number }> = [];

  for (let index = -12; index <= 12; index += 1) {
    const cible = new Date(
      aujourdHui.getFullYear(),
      aujourdHui.getMonth() + index,
      1,
    );

    result.push({
      annee: cible.getFullYear(),
      mois: cible.getMonth() + 1,
    });
  }

  return result;
}

function CalendarStatusBadge({
  statut,
}: {
  statut?: string;
}) {
  const style = statutStyle(statut);

  return (
    <span
      className="inline-flex h-6 items-center gap-1 rounded-md border px-2 text-[10px] font-semibold"
      style={{
        background: style.background,
        borderColor: style.border,
        color: style.color,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: style.dot }}
      />
      {libelleStatut(statut)}
    </span>
  );
}
export default CongesSection;