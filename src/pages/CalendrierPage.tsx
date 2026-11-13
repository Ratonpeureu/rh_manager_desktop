import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import {
  AlertCircle,
  Bell,
  Briefcase,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  Users as UsersIcon,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "react-hot-toast";
import {
  calendarCreate,
  calendarDelete,
  calendarEventsForMonth,
  calendarUpdate,
  type CalEventPayload,
  type CalEventType,
} from "@/lib/api_routes/calendar_event_api";
import {
  presenceCalendar,
  presenceDaily,
} from "@/lib/api_routes/pointage_api";
import { Spinner, LoadingBlock } from "@/components/ui/Spinner";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { createPortal } from "react-dom";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const MONTHS_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

type DayCell = {
  date: string;
  day: number;
  is_weekend?: boolean;
  is_holiday?: boolean;
  in_month?: boolean;
  total_employes?: number;
  presents?: number;
  absents?: number;
  retards?: number;
  taux?: number;
  [key: string]: unknown;
};

type FieldKey =
  | "time"
  | "allDay"
  | "location"
  | "description"
  | "participants"
  | "priority";

type EtypeMeta = {
  label: string;
  hint: string;
  dot: string;
  chip: string;
  gradient: string;
  icon: LucideIcon;
  fields: FieldKey[];
  titlePlaceholder: string;
  descPlaceholder: string;
  locationPlaceholder?: string;
  descLabel: string;
};

const ETYPE_META: Record<string, EtypeMeta> = {
  rendezvous: {
    label: tt("Rendez-vous"),
    hint: tt("Heure, lieu et participants"),
    dot: "bg-emerald-500",
    chip: "bg-emerald-50 border-emerald-200 text-emerald-700",
    gradient: "linear-gradient(135deg, #34D399 0%, #059669 100%)",
    icon: MapPin,
    fields: ["time", "allDay", "location", "description", "participants"],
    titlePlaceholder: tt("Rendez-vous avec…"),
    locationPlaceholder: tt("Salle B, café, adresse…"),
    descLabel: tt("Détails"),
    descPlaceholder: tt("Sujet, contexte, ordre du jour…"),
  },
  entretien_rh: {
    label: tt("Entretien RH"),
    hint: tt("Entretien avec un collaborateur"),
    dot: "bg-violet-500",
    chip: "bg-violet-50 border-violet-200 text-violet-700",
    gradient: "linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)",
    icon: UsersIcon,
    fields: ["time", "location", "description", "participants"],
    titlePlaceholder: tt("Entretien annuel · J. Dupont"),
    locationPlaceholder: tt("Bureau RH, visio…"),
    descLabel: tt("Sujet de l'entretien"),
    descPlaceholder: tt("Points à aborder, objectifs…"),
  },
  entretien_ia: {
    label: tt("Entretien IA"),
    hint: tt("Entretien automatisé / pré-screening"),
    dot: "bg-cyan-500",
    chip: "bg-cyan-50 border-cyan-200 text-cyan-700",
    gradient: "linear-gradient(135deg, #22D3EE 0%, #0891B2 100%)",
    icon: Sparkles,
    fields: ["time", "description", "participants"],
    titlePlaceholder: tt("Pré-screening IA · poste X"),
    descLabel: tt("Critères / contexte"),
    descPlaceholder: tt("Compétences ciblées, questions clés…"),
  },
  rappel: {
    label: tt("Rappel"),
    hint: tt("Notification à une heure précise"),
    dot: "bg-accent-500",
    chip: "bg-accent-50 border-accent-300 text-accent-700",
    gradient: "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
    icon: Bell,
    fields: ["time", "description"],
    titlePlaceholder: tt("Relancer le candidat…"),
    descLabel: tt("Note"),
    descPlaceholder: tt("Détail du rappel…"),
  },
  memo: {
    label: tt("Mémo"),
    hint: tt("Simple note datée — pas de lieu, pas d'horaire"),
    dot: "bg-pink-500",
    chip: "bg-pink-50 border-pink-200 text-pink-700",
    gradient: "linear-gradient(135deg, #F472B6 0%, #DB2777 100%)",
    icon: StickyNote,
    fields: ["description"],
    titlePlaceholder: tt("Titre du mémo"),
    descLabel: tt("Contenu du mémo"),
    descPlaceholder: tt("Écris ce dont tu veux te souvenir…"),
  },
  note: {
    label: tt("Note"),
    hint: tt("Note interne longue"),
    dot: "bg-indigo-500",
    chip: "bg-indigo-50 border-indigo-200 text-indigo-700",
    gradient: "linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)",
    icon: FileText,
    fields: ["description", "priority"],
    titlePlaceholder: tt("Sujet de la note"),
    descLabel: tt("Contenu"),
    descPlaceholder: tt("Rédige ta note…"),
  },
  appel: {
    label: tt("Appel"),
    hint: tt("Appel téléphonique planifié"),
    dot: "bg-blue-500",
    chip: "bg-blue-50 border-blue-200 text-blue-700",
    gradient: "linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)",
    icon: Phone,
    fields: ["time", "description", "participants"],
    titlePlaceholder: tt("Appel · M. Martin"),
    descLabel: tt("Sujet de l'appel"),
    descPlaceholder: tt("Points à discuter…"),
  },
  visio: {
    label: tt("Visio"),
    hint: tt("Réunion en visioconférence"),
    dot: "bg-teal-500",
    chip: "bg-teal-50 border-teal-200 text-teal-700",
    gradient: "linear-gradient(135deg, #2DD4BF 0%, #0D9488 100%)",
    icon: Video,
    fields: ["time", "location", "description", "participants"],
    titlePlaceholder: tt("Visio équipe…"),
    locationPlaceholder: tt("Lien Meet / Zoom / Teams"),
    descLabel: tt("Ordre du jour"),
    descPlaceholder: tt("Points à aborder…"),
  },
  tache: {
    label: tt("Tâche"),
    hint: tt("À faire avant la fin de journée"),
    dot: "bg-orange-500",
    chip: "bg-orange-50 border-orange-200 text-orange-700",
    gradient: "linear-gradient(135deg, #FB923C 0%, #EA580C 100%)",
    icon: Briefcase,
    fields: ["allDay", "time", "description", "priority"],
    titlePlaceholder: tt("Préparer le rapport…"),
    descLabel: tt("Détails"),
    descPlaceholder: tt("Sous-tâches, dépendances…"),
  },
  autre: {
    label: tt("Autre"),
    hint: tt("Événement libre"),
    dot: "bg-ink-500",
    chip: "bg-ink-100 border-ink-300 text-ink-700",
    gradient: "linear-gradient(135deg, #928E7C 0%, #494638 100%)",
    icon: AlertCircle,
    fields: ["time", "allDay", "location", "description"],
    titlePlaceholder: tt("Titre…"),
    descLabel: tt("Description"),
    descPlaceholder: tt("Détails…"),
  },
};

const ETYPE_OPTIONS: { value: string; group: string }[] = [
  { value: "rendezvous", group: "Agenda" },
  { value: "entretien_rh", group: "Agenda" },
  { value: "entretien_ia", group: "Agenda" },
  { value: "appel", group: "Agenda" },
  { value: "visio", group: "Agenda" },
  { value: "rappel", group: "Notes" },
  { value: "memo", group: "Notes" },
  { value: "note", group: "Notes" },
  { value: "tache", group: "Notes" },
  { value: "autre", group: "Notes" },
];

function meta(etype?: string | null): EtypeMeta {
  return ETYPE_META[etype || "autre"] || ETYPE_META.autre;
}

function hasField(etype: string | undefined, field: FieldKey): boolean {
  return meta(etype).fields.includes(field);
}

function isEventExpired(event: CalEventPayload): boolean {
  if (!event.edate) return false;

  const now = new Date();
  const date = event.all_day
    ? new Date(`${event.edate}T23:59:59`)
    : new Date(`${event.edate}T${event.h0 || "23:59"}:00`);

  return date < now;
}

function extractDays(payload: unknown): DayCell[] {
  if (!payload) return [];

  if (Array.isArray(payload)) {
    return payload.flat().filter(
      (cell): cell is DayCell =>
        typeof cell === "object" &&
        cell !== null &&
        "date" in cell &&
        typeof cell.date === "string",
    );
  }

  if (typeof payload !== "object") return [];

  const data = payload as Record<string, unknown>;

  if (Array.isArray(data.days)) return extractDays(data.days);
  if (data.calendar) return extractDays(data.calendar);
  if (Array.isArray(data.weeks)) return extractDays(data.weeks);
  if (data.data) return extractDays(data.data);
  if (data.result) return extractDays(data.result);

  return [];
}

function extractEvents(payload: unknown): CalEventPayload[] {
  if (!payload) return [];

  if (Array.isArray(payload)) {
    return payload as CalEventPayload[];
  }

  if (typeof payload !== "object") return [];

  const data = payload as Record<string, unknown>;

  if (Array.isArray(data.events)) return data.events as CalEventPayload[];
  if (Array.isArray(data.data)) return data.data as CalEventPayload[];
  if (Array.isArray(data.result)) return data.result as CalEventPayload[];

  return [];
}

function dateOnly(value?: string | null): string | null {
  return value ? value.slice(0, 10) : null;
}

function isoFromYMD(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function buildMonthGrid(
  year: number,
  month: number,
  cells: DayCell[],
): DayCell[] {
  const byDate = new Map<string, DayCell>();

  cells.forEach((cell) => {
    const key = dateOnly(cell.date);

    if (key) {
      byDate.set(key, cell);
    }
  });

  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0));
  const startIndex = (firstDay.getUTCDay() + 6) % 7;
  const totalDays = lastDay.getUTCDate();
  const grid: DayCell[] = [];

  for (let offset = startIndex; offset > 0; offset -= 1) {
    const date = new Date(Date.UTC(year, month - 1, 1 - offset));
    const iso = isoFromYMD(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
    );

    grid.push(
      byDate.get(iso) || {
        date: iso,
        day: date.getUTCDate(),
        in_month: false,
      },
    );
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const iso = isoFromYMD(year, month, day);
    const cell = byDate.get(iso);

    grid.push(
      cell
        ? { ...cell, in_month: true }
        : { date: iso, day, in_month: true },
    );
  }

  let followingDay = 1;

  while (grid.length < 42) {
    const date = new Date(Date.UTC(year, month, followingDay));
    const iso = isoFromYMD(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
    );

    grid.push(
      byDate.get(iso) || {
        date: iso,
        day: date.getUTCDate(),
        in_month: false,
      },
    );

    followingDay += 1;
  }

  return grid;
}

function heatStyle(cell: DayCell): CSSProperties {
  if (!cell.in_month) return {};

  if (cell.is_weekend) {
    return {
      background:
        "repeating-linear-gradient(135deg,#F6F5EE 0 6px,#EEEDE3 6px 12px)",
    };
  }

  if (typeof cell.taux !== "number") {
    return { background: "#FFFFFF" };
  }

  const taux = Math.max(0, Math.min(100, cell.taux)) / 100;

  return {
    background: `rgb(${Math.round(255 + (245 - 255) * taux)},${Math.round(
      255 + (197 - 255) * taux,
    )},${Math.round(255 + (24 - 255) * taux)})`,
  };
}

function formatLongDate(iso: string): string {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString(appLocale(), {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function getDailyEmployees(daily: unknown): Record<string, unknown>[] {
  if (!daily) return [];

  if (Array.isArray(daily)) {
    return daily.filter(
      (row): row is Record<string, unknown> =>
        typeof row === "object" && row !== null,
    );
  }

  if (typeof daily !== "object") return [];

  const payload = daily as Record<string, unknown>;
  const source =
    payload.employees ||
    payload.data ||
    payload.rows ||
    payload.result ||
    [];

  return Array.isArray(source)
    ? source.filter(
        (row): row is Record<string, unknown> =>
          typeof row === "object" && row !== null,
      )
    : [];
}

function emptyEvent(date: string): CalEventPayload {
  return {
    title: "",
    etype: "rendezvous" as CalEventType,
    edate: date,
    h0: "09:00",
    h1: "10:00",
    note: "",
    description: "",
    location: "",
    reminder: false,
    rmin: 30,
    all_day: false,
  };
}

export default function CalendrierPage() {
  const today = new Date();
  const todayISO = isoFromYMD(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate(),
  );

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [calendar, setCalendar] = useState<DayCell[]>([]);
  const [loadingCal, setLoadingCal] = useState(false);
  const [events, setEvents] = useState<CalEventPayload[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [daily, setDaily] = useState<unknown>(null);
  const [loadingDay, setLoadingDay] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<CalEventPayload | null>(null);

  useEffect(() => {
    let cancelled = false;

    setLoadingCal(true);

    presenceCalendar(year, month)
      .then((response) => {
        if (!cancelled) {
          setCalendar(extractDays(response));
        }
      })
      .catch((error: { message?: string }) => {
        if (!cancelled) {
          toast.error(error?.message || tt("Calendrier indisponible"));
          setCalendar([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingCal(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [year, month]);

  const loadEvents = useCallback(async () => {
    setLoadingEvents(true);

    try {
      const response = await calendarEventsForMonth(year, month);
      setEvents(extractEvents(response));
    } catch (error) {
      const apiError = error as { message?: string };
      toast.error(apiError?.message || tt("Événements indisponibles"));
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, [year, month]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (!selected) {
      setDaily(null);
      return;
    }

    let cancelled = false;

    setLoadingDay(true);

    presenceDaily(selected)
      .then((response) => {
        if (!cancelled) {
          setDaily(response);
        }
      })
      .catch((error: { message?: string }) => {
        if (!cancelled) {
          toast.error(error?.message || tt("Détail indisponible"));
          setDaily(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingDay(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selected]);

  const grid = useMemo(
    () => buildMonthGrid(year, month, calendar),
    [year, month, calendar],
  );

  const eventsByDay = useMemo(() => {
    const byDay = new Map<string, CalEventPayload[]>();

    events.forEach((event) => {
      const key = dateOnly(event.edate);

      if (!key) return;

      const current = byDay.get(key) || [];
      current.push(event);
      byDay.set(key, current);
    });

    byDay.forEach((items) => {
      items.sort((left, right) =>
        (left.h0 || "00:00").localeCompare(right.h0 || "00:00"),
      );
    });

    return byDay;
  }, [events]);

  const dayEvents = selected ? eventsByDay.get(selected) || [] : [];

  const monthStats = useMemo(() => {
    const inMonth = grid.filter(
      (cell) => cell.in_month && !cell.is_weekend,
    );

    const totalPresents = inMonth.reduce(
      (sum, cell) => sum + (cell.presents || 0),
      0,
    );

    const totalAbsents = inMonth.reduce(
      (sum, cell) => sum + (cell.absents || 0),
      0,
    );

    const totalRetards = inMonth.reduce(
      (sum, cell) => sum + (cell.retards || 0),
      0,
    );

    const rates = inMonth
      .map((cell) => cell.taux)
      .filter((rate): rate is number => typeof rate === "number");

    const avgTaux =
      rates.length > 0
        ? Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length)
        : 0;

    return {
      totalPresents,
      totalAbsents,
      totalRetards,
      avgTaux,
      totalEvents: events.length,
    };
  }, [events.length, grid]);

  const dailyEmployees = useMemo(() => getDailyEmployees(daily), [daily]);

  const selectedCell = selected
    ? grid.find((cell) => dateOnly(cell.date) === selected)
    : null;

  const previousMonth = () => {
    if (month === 1) {
      setYear((current) => current - 1);
      setMonth(12);
      return;
    }

    setMonth((current) => current - 1);
  };

  const nextMonth = () => {
    if (month === 12) {
      setYear((current) => current + 1);
      setMonth(1);
      return;
    }

    setMonth((current) => current + 1);
  };

  const openCreate = (date: string) => {
    setEditing(emptyEvent(date));
    setEditorOpen(true);
  };

  const openEdit = (event: CalEventPayload) => {
    setEditing({ ...event });
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditing(null);
  };

  const saveEvent = async (event: CalEventPayload) => {
    const eventMeta = meta(event.etype);
    const cleaned: CalEventPayload = { ...event };

    if (!eventMeta.fields.includes("time")) {
      cleaned.h0 = undefined;
      cleaned.h1 = undefined;
    }

    if (!eventMeta.fields.includes("allDay")) {
      cleaned.all_day = false;
    }

    if (!eventMeta.fields.includes("location")) {
      cleaned.location = "";
    }

    if (cleaned.all_day) {
      cleaned.h0 = undefined;
      cleaned.h1 = undefined;
    }

    try {
      if (cleaned.id) {
        await calendarUpdate(cleaned.id, cleaned);
        toast.success(tt("Événement mis à jour"));
      } else {
        await calendarCreate(cleaned);
        toast.success(tt("Événement créé"));
      }

      closeEditor();
      void loadEvents();
    } catch (error) {
      const apiError = error as { message?: string };
      toast.error(apiError?.message || tt("Erreur sauvegarde"));
    }
  };

  const removeEvent = async (id: string) => {
    if (!window.confirm(tt("Supprimer cet événement ?"))) return;

    try {
      await calendarDelete(id);
      toast.success(tt("Supprimé"));
      void loadEvents();
    } catch (error) {
      const apiError = error as { message?: string };
      toast.error(apiError?.message || tt("Erreur suppression"));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-8 lg:py-10 animate-fade-in">
      <header
        className="relative panel overflow-hidden animate-slide-up mb-8"
        style={{
          background:
            "linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)",
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)",
            backgroundSize: "14px 14px",
          }}
        />

        <div
          className="absolute -top-24 -end-24 h-72 w-72 rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(245,197,24,0.32) 0%, transparent 70%)",
          }}
        />

        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

        <div className="relative flex items-end justify-between gap-6 flex-wrap px-6 lg:px-8 py-6 lg:py-7">
          <div>
            <div className="label-micro mb-3 flex items-center gap-2">
              <CalendarPlus className="h-3 w-3 text-accent-600" />{tt("Présence · Vue mensuelle")}</div>

            <h1 className="font-display text-4xl md:text-5xl leading-[1.05] text-ink-900 tracking-tight">
              {MONTHS_FR[month - 1]}{" "}
              <em className="not-italic relative inline-block">
                <span className="relative z-10 text-gradient-y">{year}</span>
                <span
                  className="absolute start-0 end-0 bottom-1 h-3 -z-0 rounded-sm"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)",
                  }}
                />
              </em>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white border border-ink-300 rounded-md shadow-flat overflow-hidden">
              <button
                type="button"
                onClick={previousMonth}
                className="h-10 w-10 inline-flex items-center justify-center hover:bg-ink-50 text-ink-700 transition-colors"
                aria-label={tt("Mois précédent")}
              >
                <ChevronLeft size={16} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setYear(today.getFullYear());
                  setMonth(today.getMonth() + 1);
                  setSelected(todayISO);
                }}
                className="h-10 px-4 text-[12px] font-semibold border-x border-ink-200 hover:bg-accent-50 text-ink-800 hover:text-accent-700 transition-colors"
              >{tt("Aujourd'hui")}</button>

              <button
                type="button"
                onClick={nextMonth}
                className="h-10 w-10 inline-flex items-center justify-center hover:bg-ink-50 text-ink-700 transition-colors"
                aria-label={tt("Mois suivant")}
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <Button
              variant="accent"
              size="md"
              onClick={() => openCreate(selected || todayISO)}
            >
              <CalendarPlus className="h-3.5 w-3.5" />{tt("Nouvel événement")}</Button>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
        <Kpi label={tt("Événements")} value={monthStats.totalEvents} />
      </section>

      <section className="animate-slide-up grid xl:grid-cols-[minmax(0,1fr)_430px] gap-6 items-start">
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="section-rule">
              <h2 className="section-title">{tt("Calendrier")}</h2>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-ink-500">
              {(loadingCal || loadingEvents) && <Spinner size="sm" />}
              <Legend />
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="grid grid-cols-7 border-b-2 border-ink-200 bg-gradient-to-b from-ink-100/60 to-transparent">
              {WEEKDAYS.map((day, index) => (
                <div
                  key={day}
                  className={`label-micro text-center py-3 ${
                    index >= 5 ? "text-ink-400" : ""
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 bg-ink-200 gap-px">
              {grid.map((cell, index) => {
                const iso = dateOnly(cell.date) || "";
                const isToday = iso === todayISO;
                const isSelected = iso === selected;
                const isInMonth = Boolean(cell.in_month);
                const isHoliday = Boolean(cell.is_holiday);
                const isWeekend = Boolean(cell.is_weekend);
                const dayEventsForCell = eventsByDay.get(iso) || [];
                const dayNumber = cell.day ?? Number(iso.slice(-2));

                return (
                  <button
                    key={`${iso}_${index}`}
                    type="button"
                    onClick={() => isInMonth && setSelected(iso)}
                    disabled={!isInMonth}
                    title={
                      isInMonth && typeof cell.taux === "number"
                        ? `${iso} · ${cell.taux}% · ${
                            cell.presents ?? 0
                          } prés. · ${cell.retards ?? 0} ret. · ${
                            cell.absents ?? 0
                          } abs.${
                            dayEventsForCell.length
                              ? ` · ${dayEventsForCell.length} évt`
                              : ""
                          }`
                        : `${iso}${
                            dayEventsForCell.length
                              ? ` · ${dayEventsForCell.length} évt`
                              : ""
                          }`
                    }
                    style={heatStyle(cell)}
                    className={[
                      "relative h-24 sm:h-28 p-2 text-start transition-all duration-150",
                      !isInMonth
                        ? "opacity-40 cursor-default"
                        : "hover:brightness-95 cursor-pointer",
                      isSelected ? "ring-1 ring-accent-400 ring-inset z-10" : "",
                      isToday && !isSelected
                        ? "outline outline-2 outline-ink-900 outline-offset-[-2px]"
                        : "",
                    ].join(" ")}
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={[
                          "inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded text-[12px] font-mono font-semibold tabular-nums leading-none",
                          !isInMonth
                            ? "text-ink-400"
                            : isToday
                              ? "text-ink-900 bg-accent-400 shadow-flat"
                              : isWeekend
                                ? "text-ink-400"
                                : "text-ink-800",
                        ].join(" ")}
                      >
                        {dayNumber}
                      </span>

                      {isHoliday && !isToday && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-ink-400"
                          aria-label={tt("Jour férié")}
                        />
                      )}
                    </div>

                    {isInMonth && dayEventsForCell.length > 0 && (
                      <div className="absolute top-9 start-1.5 end-1.5 space-y-0.5 overflow-hidden">
                        {dayEventsForCell.slice(0, 2).map((event) => {
                          const eventMeta = meta(event.etype);

                          return (
                            <div
                              key={event.id}
                              className={`flex items-center gap-1 px-1 py-0.5 rounded-sm truncate text-[10px] leading-tight border ${eventMeta.chip} shadow-flat`}
                            >
                              <span
                                className={`shrink-0 h-1.5 w-1.5 rounded-full ${eventMeta.dot}`}
                              />

                              <span className="truncate font-semibold">
                                {event.h0 &&
                                  !event.all_day &&
                                  hasField(event.etype, "time") && (
                                    <span className="font-mono opacity-70 me-1">
                                      {event.h0}
                                    </span>
                                  )}
                                {event.title || eventMeta.label}
                              </span>
                            </div>
                          );
                        })}

                        {dayEventsForCell.length > 2 && (
                          <div className="text-[10px] text-ink-600 font-mono font-semibold px-1">{tt("+{{count}} autre(s)", { count: dayEventsForCell.length - 2 })}</div>
                        )}
                      </div>
                    )}

                    {isInMonth &&
                      typeof cell.taux === "number" &&
                      !isWeekend &&
                      dayEventsForCell.length === 0 && (
                        <div className="absolute bottom-1.5 start-2 text-[10px] font-mono font-semibold tabular-nums text-ink-700/80">
                          {cell.taux}%
                        </div>
                      )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="xl:sticky xl:top-6">
          {!selected ? (
            <div className="panel p-6 text-center">
              <CalendarPlus className="h-6 w-6 text-accent-600 mx-auto mb-3" />
              <div className="label-micro">{tt("Sélectionnez une date")}</div>
              <p className="text-[12px] text-ink-600 mt-2 leading-relaxed">{tt("Les événements et pointages de la journée apparaîtront ici.")}</p>
            </div>
          ) : (
            <section
              className="panel overflow-hidden"
              aria-label={tt("Détail du {{formatLongDate}}", { formatLongDate: formatLongDate(selected) })}
            >
              <div
                className="relative overflow-hidden border-b border-ink-200 px-5 py-4"
                style={{
                  background:
                    "linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 70%, #FFF8D6 100%)",
                }}
              >
                <div
                  className="pointer-events-none absolute -end-10 -top-10 h-28 w-28 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(245,197,24,0.30) 0%, transparent 72%)",
                  }}
                />

                <div className="relative flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="label-micro mb-1">{tt("Détail du jour")}</div>

                    <h2 className="font-display text-xl leading-tight text-ink-900">
                      {formatLongDate(selected)}
                    </h2>

                    {selectedCell && typeof selectedCell.taux === "number" && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="label-micro">{tt("Taux de présence")}</span>
                        <span className="font-mono text-sm font-bold text-accent-700">
                          {selectedCell.taux}%
                        </span>
                      </div>
                    )}
                  </div>

                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setSelected(null)}
                    aria-label={tt("Fermer le détail du jour")}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="max-h-[calc(100vh-12rem)] overflow-y-auto">
                <div className="border-b border-ink-200 px-5 py-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="label-micro">{tt("Agenda")}</div>
                      <div className="mt-1 text-[13px] font-semibold text-ink-900">{tt("{{count}} événement(s)", { count: dayEvents.length })}</div>
                    </div>

                    <Button
                      variant="accent"
                      size="sm"
                      onClick={() => openCreate(selected)}
                    >
                      <Plus className="h-3.5 w-3.5" />{tt("Ajouter")}</Button>
                  </div>

                  {dayEvents.length === 0 ? (
                    <div className="rounded-md border border-dashed border-ink-300 bg-ink-50 px-4 py-5 text-center">
                      <Bell className="mx-auto mb-2 h-4 w-4 text-accent-600" />

                      <p className="label-micro">{tt("Aucun événement")}</p>

                      <button
                        type="button"
                        onClick={() => openCreate(selected)}
                        className="mt-2 text-[12px] font-semibold text-ink-800 decoration-accent-500 decoration-2 underline-offset-4 hover:text-accent-700 hover:underline"
                      >{tt("Créer le premier")}</button>
                    </div>
                  ) : (
                    <ul className="-mx-5">
                      {dayEvents.map((event) => (
                        <EventRow
                          key={event.id}
                          event={event}
                          onEdit={() => openEdit(event)}
                          onDelete={() => event.id && void removeEvent(event.id)}
                          expired={isEventExpired(event)}
                        />
                      ))}
                    </ul>
                  )}
                </div>

              </div>
            </section>
          )}
        </aside>
      </section>

      {editorOpen && editing && (
        <EventEditor
          event={editing}
          onChange={setEditing}
          onClose={closeEditor}
          onSave={() => void saveEvent(editing)}
        />
      )}
    </div>
  );
}

function EventRow({
  event,
  onEdit,
  onDelete,
  expired,
}: {
  event: CalEventPayload;
  onEdit: () => void;
  onDelete: () => void;
  expired?: boolean;
}) {
  const eventMeta = meta(event.etype);
  const Icon = eventMeta.icon;
  const showTime = hasField(event.etype, "time");
  const showLocation = hasField(event.etype, "location");

  return (
    <li
      className={[
        "px-4 py-3 border-b border-ink-100 last:border-b-0 hover:bg-accent-50/40 transition-colors group",
        expired ? "opacity-50 grayscale" : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-3">
        <div
          className="shrink-0 h-9 w-9 rounded-md flex items-center justify-center text-white shadow-raise"
          style={{ background: eventMeta.gradient }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span
              className={`inline-flex items-center px-1.5 h-[18px] text-[10px] font-bold uppercase tracking-wider rounded-sm border ${eventMeta.chip}`}
            >
              {eventMeta.label}
            </span>

            {event.reminder && (
              <span className="inline-flex items-center gap-1 px-1.5 h-[18px] text-[10px] font-semibold rounded-sm border border-accent-300 bg-accent-50 text-accent-700">
                <Bell className="h-2.5 w-2.5" />
                {event.rmin ? `${event.rmin}m` : tt("Rappel")}
              </span>
            )}

            {expired && (
              <span className="inline-flex items-center px-1.5 h-[18px] text-[10px] font-bold uppercase rounded-sm border border-ink-300 bg-ink-100 text-ink-600">{tt("Expiré")}</span>
            )}
          </div>

          <div
            className={`text-[13px] font-semibold text-ink-900 truncate ${
              expired ? "line-through" : ""
            }`}
          >
            {event.title || eventMeta.label}
          </div>

          {(showTime || showLocation) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-ink-600">
              {showTime &&
                (event.all_day ? (
                  <span className="font-mono font-semibold">{tt("Toute la journée")}</span>
                ) : (
                  (event.h0 || event.h1) && (
                    <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums">
                      <Clock className="h-3 w-3 text-ink-400" />
                      {event.h0 || "—"}
                      {event.h1 ? ` → ${event.h1}` : ""}
                    </span>
                  )
                ))}

              {showLocation && event.location && (
                <span className="inline-flex items-center gap-1 truncate font-medium">
                  <MapPin className="h-3 w-3 text-ink-400" />
                  <span className="truncate">{event.location}</span>
                </span>
              )}
            </div>
          )}

          {(event.description || event.note) && (
            <div className="text-[12px] text-ink-700 mt-1.5 leading-relaxed line-clamp-2">
              {event.description || event.note}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={onEdit}
            className="h-7 w-7 inline-flex items-center justify-center rounded border border-ink-200 bg-white hover:bg-accent-50 hover:border-accent-400 text-ink-700 hover:text-accent-700 shadow-flat transition-all"
            title={tt("Éditer")}
          >
            <Pencil className="h-3 w-3" />
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="h-7 w-7 inline-flex items-center justify-center rounded border border-ink-200 bg-white hover:bg-red-50 hover:border-red-300 text-danger shadow-flat transition-all"
            title={tt("Supprimer")}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </li>
  );
}

function EventEditor({
  event,
  onChange,
  onClose,
  onSave,
}: {
  event: CalEventPayload;
  onChange: (event: CalEventPayload) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const set = <K extends keyof CalEventPayload>(
    key: K,
    value: CalEventPayload[K],
  ) => onChange({ ...event, [key]: value });

  const eventMeta = meta(event.etype);
  const Icon = eventMeta.icon;
  const canSave = Boolean(event.title.trim() && event.edate);

  const groups = useMemo(() => {
    const grouped: Record<string, typeof ETYPE_OPTIONS> = {};

    ETYPE_OPTIONS.forEach((option) => {
      if (!grouped[option.group]) {
        grouped[option.group] = [];
      }

      grouped[option.group].push(option);
    });

    return grouped;
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink-900/50 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white border-s border-ink-200 shadow-raise-lg w-full max-w-2xl h-full overflow-y-auto animate-slide-up"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
      >
        <div
          className="relative px-6 py-5 border-b border-ink-200 sticky top-0 z-10 overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 100%)",
          }}
        >
          <div
            className="absolute -top-16 -end-16 h-40 w-40 rounded-full pointer-events-none opacity-60"
            style={{ background: eventMeta.gradient, filter: "blur(40px)" }}
          />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="h-12 w-12 shrink-0 rounded-md flex items-center justify-center text-white shadow-raise"
                style={{ background: eventMeta.gradient }}
              >
                <Icon className="h-5 w-5" strokeWidth={2.2} />
              </div>

              <div className="min-w-0">
                <div className="label-micro">
                  {event.id ? tt("Édition") : tt("Nouveau")} · {eventMeta.label}
                </div>

                <h3 className="font-display text-2xl text-ink-900 leading-tight truncate">
                  {event.id
                    ? tt("Modifier l'événement")
                    : tt("Créer un événement")}
                </h3>

                <div className="text-[11px] text-ink-500 mt-0.5 font-medium">
                  {eventMeta.hint}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-ink-300 bg-white hover:bg-ink-50 text-ink-700 shadow-flat transition-colors"
              aria-label={tt("Fermer")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <span className="label-base">{tt("Type d'événement")}</span>

            {Object.entries(groups).map(([group, options]) => (
              <div key={group} className="mb-3 last:mb-0">
                <div className="label-micro mb-2 text-[9px]">{group}</div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {options.map((option) => {
                    const optionMeta = meta(option.value);
                    const OptionIcon = optionMeta.icon;
                    const active = event.etype === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() =>
                          set("etype", option.value as CalEventType)
                        }
                        title={optionMeta.hint}
                        className={[
                          "relative flex flex-col items-center gap-1.5 p-2.5 rounded-md border text-center transition-all duration-150",
                          active
                            ? "border-accent-500 shadow-glow-y -translate-y-0.5"
                            : "border-ink-200 bg-white hover:border-ink-300 hover:-translate-y-0.5 hover:shadow-flat",
                        ].join(" ")}
                        style={
                          active
                            ? {
                                background:
                                  "linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)",
                              }
                            : undefined
                        }
                      >
                        <div
                          className="h-7 w-7 rounded-md flex items-center justify-center text-white shadow-flat"
                          style={{ background: optionMeta.gradient }}
                        >
                          <OptionIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
                        </div>

                        <span className="text-[11px] font-semibold text-ink-900 leading-tight">
                          {optionMeta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <Field label={tt("Titre")} required>
            <Input
              value={event.title}
              onChange={(inputEvent) => set("title", inputEvent.target.value)}
              placeholder={eventMeta.titlePlaceholder}
              autoFocus
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={tt("Date")} required>
              <Input
                type="date"
                value={event.edate}
                onChange={(inputEvent) => set("edate", inputEvent.target.value)}
              />
            </Field>

            {hasField(event.etype, "allDay") && (
              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 h-10 px-3 rounded-md border border-ink-200 bg-ink-100/40 cursor-pointer w-full hover:bg-ink-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={Boolean(event.all_day)}
                    onChange={(inputEvent) =>
                      set("all_day", inputEvent.target.checked)
                    }
                    className="h-3.5 w-3.5 accent-accent-500"
                  />

                  <span className="text-[12px] text-ink-800 font-medium">{tt("Toute la journée")}</span>
                </label>
              </div>
            )}
          </div>

          {hasField(event.etype, "time") && !event.all_day && (
            <div className="grid grid-cols-2 gap-4 animate-fade-in">
              <Field label={event.etype === "rappel" ? tt("Heure") : tt("Début")}>
                <Input
                  type="time"
                  value={event.h0 || ""}
                  onChange={(inputEvent) => set("h0", inputEvent.target.value)}
                />
              </Field>

              {event.etype !== "rappel" && (
                <Field label={tt("Fin")}>
                  <Input
                    type="time"
                    value={event.h1 || ""}
                    onChange={(inputEvent) =>
                      set("h1", inputEvent.target.value)
                    }
                  />
                </Field>
              )}
            </div>
          )}

          {hasField(event.etype, "location") && (
            <Field
              label={tt("Lieu")}
              hint={tt("Adresse, salle, lien visio…")}
              className="animate-fade-in"
            >
              <Input
                value={event.location || ""}
                onChange={(inputEvent) =>
                  set("location", inputEvent.target.value)
                }
                placeholder={
                  eventMeta.locationPlaceholder || tt("Salle, adresse, lien…")
                }
              />
            </Field>
          )}

          {hasField(event.etype, "description") && (
            <Field
              label={eventMeta.descLabel}
              required={event.etype === "memo"}
              className="animate-fade-in"
            >
              <Textarea
                value={event.description || ""}
                onChange={(inputEvent) =>
                  set("description", inputEvent.target.value)
                }
                rows={event.etype === "memo" || event.etype === "note" ? 6 : 4}
                placeholder={eventMeta.descPlaceholder}
              />
            </Field>
          )}

          {hasField(event.etype, "priority") && (
            <Field label={tt("Priorité")} className="animate-fade-in">
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    value: "low",
                    label: tt("Basse"),
                    color: "border-ink-200 bg-white text-ink-700",
                    active:
                      "border-emerald-400 bg-emerald-50 text-emerald-700",
                  },
                  {
                    value: "normal",
                    label: tt("Normale"),
                    color: "border-ink-200 bg-white text-ink-700",
                    active: "border-accent-500 bg-accent-50 text-accent-700",
                  },
                  {
                    value: "high",
                    label: tt("Haute"),
                    color: "border-ink-200 bg-white text-ink-700",
                    active: "border-red-400 bg-red-50 text-red-700",
                  },
                ].map((priority) => {
                  const eventWithPriority = event as CalEventPayload & {
                    priority?: string;
                  };

                  const active = eventWithPriority.priority === priority.value;

                  return (
                    <button
                      key={priority.value}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...event,
                          priority: priority.value,
                        } as CalEventPayload)
                      }
                      className={[
                        "h-10 px-3 rounded-md border text-[12px] font-semibold transition-all",
                        active
                          ? `${priority.active} shadow-flat`
                          : `${priority.color} hover:border-ink-300`,
                      ].join(" ")}
                    >
                      {priority.label}
                    </button>
                  );
                })}
              </div>
            </Field>
          )}

          <div
            className={[
              "rounded-lg border transition-all overflow-hidden",
              event.reminder
                ? "border-accent-400 shadow-glow-y"
                : "border-ink-200",
            ].join(" ")}
            style={
              event.reminder
                ? {
                    background:
                      "linear-gradient(180deg, #FFFDF2 0%, #FFF8D6 100%)",
                  }
                : { background: "#FAFAF7" }
            }
          >
            <label className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer">
              <div className="flex items-center gap-3">
                <div
                  className="h-9 w-9 rounded-md flex items-center justify-center transition-all"
                  style={
                    event.reminder
                      ? {
                          background:
                            "linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)",
                          boxShadow:
                            "inset 0 1px 0 rgba(255,255,255,0.6), 0 1px 0 rgba(184,136,0,0.4)",
                        }
                      : { background: "#EEEDE3" }
                  }
                >
                  <Bell
                    className={`h-4 w-4 ${
                      event.reminder ? "text-ink-900" : "text-ink-500"
                    }`}
                    strokeWidth={2.2}
                  />
                </div>

                <div>
                  <div className="text-[13px] font-semibold text-ink-900">{tt("Activer le rappel")}</div>
                  <div className="text-[11px] text-ink-600">{tt("Notification avant l'événement")}</div>
                </div>
              </div>

              <span
                className={[
                  "relative inline-block h-[22px] w-10 rounded-full transition-all",
                  event.reminder
                    ? "shadow-[inset_0_1px_2px_rgba(184,136,0,0.4),0_0_0_1px_#B88800]"
                    : "shadow-press",
                ].join(" ")}
                style={
                  event.reminder
                    ? {
                        background:
                          "linear-gradient(180deg, #FFD43B 0%, #E0AE00 100%)",
                      }
                    : { background: "#D9D6C6" }
                }
              >
                <input
                  type="checkbox"
                  checked={Boolean(event.reminder)}
                  onChange={(inputEvent) =>
                    set("reminder", inputEvent.target.checked)
                  }
                  className="sr-only"
                />

                <span
                  className={[
                    "absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition-all",
                    event.reminder ? "start-[20px]" : "start-[2px]",
                  ].join(" ")}
                  style={{
                    boxShadow:
                      "0 1px 2px rgba(15,14,10,0.3), inset 0 1px 0 rgba(255,255,255,0.8)",
                  }}
                />
              </span>
            </label>

            {event.reminder && (
              <div className="px-4 pb-4 animate-fade-in">
                <div className="label-base">{tt("Délai avant l'événement")}</div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {[
                    { value: 5, label: tt("5 min") },
                    { value: 15, label: tt("15 min") },
                    { value: 30, label: tt("30 min") },
                    { value: 60, label: tt("1 h") },
                    { value: 120, label: tt("2 h") },
                    { value: 1440, label: tt("1 jour") },
                  ].map((option) => {
                    const active = (event.rmin ?? 30) === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => set("rmin", option.value)}
                        className={[
                          "h-9 rounded-md border text-[12px] font-semibold transition-all",
                          active
                            ? "border-accent-600 bg-white text-accent-700 shadow-flat"
                            : "border-ink-200 bg-white/60 text-ink-700 hover:border-accent-400 hover:text-accent-700",
                        ].join(" ")}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-ink-200 flex items-center justify-between gap-2 sticky bottom-0 bg-white shadow-[0_-1px_0_0_rgb(255_255_255)]">
          <div className="text-[11px] text-ink-500 hidden sm:block">{tt("Champs adaptés au type")}{" "}<span className="font-semibold text-ink-700">
              {eventMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose}>{tt("Annuler")}</Button>

            <Button variant="accent" onClick={onSave} disabled={!canSave}>
              {event.id ? tt("Enregistrer") : tt("Créer l'événement")}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Kpi({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className="panel panel-hover p-5 relative overflow-hidden group">
      <div
        className="absolute -top-8 -end-8 h-20 w-20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(circle, rgba(245,197,24,0.2) 0%, transparent 70%)",
        }}
      />

      <div className="flex items-center justify-between mb-3">
        <span className="label-micro">{label}</span>

        {accent && (
          <span
            className="inline-block h-1.5 w-8 rounded-full"
            style={{
              background: "linear-gradient(90deg, #FFD43B 0%, #B88800 100%)",
            }}
          />
        )}
      </div>

      <div
        className={accent ? "kpi-value-accent" : "kpi-value"}
        style={{ fontSize: 44 }}
      >
        {value}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-ink-200 shadow-flat">
      <span className="font-mono font-semibold">0%</span>

      <span
        className="inline-block h-3 w-20 rounded-sm border border-ink-200"
        style={{ background: "linear-gradient(to right,#FFFFFF,#F5C518)" }}
      />

      <span className="font-mono font-semibold">100%</span>

      <span className="mx-2 h-3 w-px bg-ink-200" />

      <span className="inline-flex items-center gap-1 font-semibold">
        <span className="h-2 w-2 rounded-full bg-accent-400 border border-accent-600" />{tt("Aujourd'hui")}</span>
    </div>
  );
}

function Hour({ value }: { value?: string }) {
  return (
    <td className="text-end">
      {value ? (
        <span className="font-mono font-semibold text-[12px] text-ink-800 tabular-nums">
          {value}
        </span>
      ) : (
        <span className="text-ink-300">—</span>
      )}
    </td>
  );
}

function StatusDot({ status }: { status?: string }) {
  const normalized = (status || "").toLowerCase();

  let color = "bg-ink-300";
  let label = status || "—";

  if (
    normalized.includes("serv") ||
    normalized.includes("présent") ||
    normalized.includes("present")
  ) {
    color = "bg-success";
    label = "Présent";
  } else if (normalized.includes("pause")) {
    color = "bg-accent-500";
    label = "Pause";
  } else if (normalized.includes("retard")) {
    color = "bg-accent-600";
    label = "Retard";
  } else if (normalized.includes("abs")) {
    color = "bg-danger";
    label = "Absent";
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-700 font-semibold">
      <span className={`h-2 w-2 rounded-full ${color} shadow-flat`} />
      {label}
    </span>
  );
}

function stringValue(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return undefined;
}