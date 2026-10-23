import { api ,buildUrl,ApiError,getToken } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// CALENDAR EVENTS
// ═══════════════════════════════════════════════════════════════════════
export type CalEventType =
    | "entretien_rh"
    | "entretien_ia"
    | "rappel"
    | "memo"
    | "rendezvous"
    | "note"
    | "autre";

export interface CalEventPayload {
    id?: string;
    title: string;
    etype?: CalEventType | string;
    edate: string;
    h0?: string;
    h1?: string;
    entreprise?: string;
    offre?: string;
    note?: string;
    reminder?: boolean;
    rmin?: number;
    src?: string;
    description?: string;
    all_day?: boolean;
    location?: string;
    participants?: string[];
    couleur?: string;
}

export async function calendarEvents(
    opts: {
        year?: number;
        month?: number;
        etype?: string;
        search?: string;
        limit?: number;
    } = {},
) {
    return api("/calendar/events", { query: { ...opts }, rawJson: true });
}

export async function calendarEventsForMonth(year: number, month: number) {
    return calendarEvents({ year, month });
}

export async function calendarSearch(keyword: string, limit = 20) {
    return calendarEvents({ search: keyword, limit });
}

export async function calendarByType(etype: CalEventType | string, limit = 50) {
    return calendarEvents({ etype, limit });
}

export async function calendarUpcoming(limit = 7) {
    return api("/calendar/events/upcoming", {
        query: { limit },
        rawJson: true,
    });
}

export async function calendarCreate(event: CalEventPayload) {
    return api("/calendar/events", {
        method: "POST",
        body: event,
        rawJson: true,
    });
}

export async function calendarUpdate(id: string, event: CalEventPayload) {
    return api(`/calendar/events/${id}`, {
        method: "PUT",
        body: { ...event, id },
        rawJson: true,
    });
}

export async function calendarDelete(id: string) {
    return api(`/calendar/events/${id}`, { method: "DELETE", rawJson: true });
}

export async function calendarLatest() {
    return api("/calendar/events/latest", { rawJson: true });
}
