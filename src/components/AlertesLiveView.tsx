// AlertesLiveView.tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bell, Clock, Mail, RefreshCw, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  calendarEventsForMonth,
  type CalEventPayload,
} from '@/lib/api_routes/calendar_event_api'
import {
  rhEmailsList,
  type RhEmail,
} from '@/lib/api_routes/email_api'
import { Spinner } from '@/components/ui/Spinner'
import { usePolling } from '@/desktop/tabActive'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const HUIT_HEURES_MS = 8 * 60 * 60 * 1000

function eventDate(e: CalEventPayload): Date | null {
  if (!e.edate) return null
  if (e.all_day) return new Date(`${e.edate}T23:59:59`)
  const h = e.h0 || '00:00'
  return new Date(`${e.edate}T${h}:00`)
}

function extractEvents(payload: unknown): CalEventPayload[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload as CalEventPayload[]
  if (typeof payload !== 'object') return []
  const d = payload as Record<string, unknown>
  if (Array.isArray(d.events)) return d.events as CalEventPayload[]
  if (Array.isArray(d.data)) return d.data as CalEventPayload[]
  if (Array.isArray(d.result)) return d.result as CalEventPayload[]
  return []
}

function extractEmails(payload: unknown): RhEmail[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload as RhEmail[]
  if (typeof payload !== 'object') return []
  const d = payload as Record<string, unknown>
  if (Array.isArray(d.emails)) return d.emails as RhEmail[]
  if (Array.isArray(d.data)) return d.data as RhEmail[]
  if (Array.isArray(d.items)) return d.items as RhEmail[]
  return []
}

function fmtDelay(ms: number): string {
  const min = Math.round(ms / 60000)
  if (min < 60) return `dans ${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `dans ${h} h` : `dans ${h} h ${m}`
}

function fmtHeure(iso?: string): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleTimeString(appLocale(), {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso.slice(11, 16)
  }
}

export function AlertesLiveView() {
  const navigate = useNavigate()
  const [events, setEvents] = useState<CalEventPayload[]>([])
  const [emails, setEmails] = useState<RhEmail[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const now = new Date()
    try {
      const [evts, mails] = await Promise.all([
        calendarEventsForMonth(now.getFullYear(), now.getMonth() + 1).catch(() => null),
        rhEmailsList('unread', 10, 0).catch(() => null),
      ])
      setEvents(extractEvents(evts))
      setEmails(extractEmails(mails))
    } finally {
      setLoading(false)
    }
  }, [])
  /*
  useEffect(() => {
    load()
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 60_000)
    const onVis = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [load])
  */

  usePolling(load, 60_000)

  const prochainsEvents = useMemo(() => {
    const now = Date.now()
    return events
      .map((e) => ({ event: e, at: eventDate(e) }))
      .filter(
        (x) =>
          x.at &&
          x.at.getTime() > now &&
          x.at.getTime() - now <= HUIT_HEURES_MS,
      )
      .sort((a, b) => a.at!.getTime() - b.at!.getTime())
      .map((x) => ({
        event: x.event,
        at: x.at!,
        delay: x.at!.getTime() - now,
      }))
  }, [events])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* ─── Événements < 8h ─── */}
      <section className="panel overflow-hidden">
        <header className="flex items-center gap-2 px-5 py-4 border-b border-ink-200">
          <span
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-900 shadow-flat"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            }}
          >
            <Clock className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <div className="flex-1">
            <div className="label-micro">{tt("Prochains 8 h")}</div>
            <div className="font-display text-lg text-ink-900 leading-none">{tt("Événements à venir")}</div>
          </div>
          <button
            onClick={load}
            className="btn-ghost h-8 w-8 p-0"
            title={tt("Actualiser")}
          >
            {loading ? (
              <Spinner size="sm" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </button>
        </header>

        {prochainsEvents.length === 0 ? (
          <div className="py-10 text-center">
            <Bell className="h-6 w-6 text-ink-300 mx-auto mb-2" />
            <p className="text-sm text-ink-500">{tt("Aucun événement dans les 8 heures.")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-150">
            {prochainsEvents.map(({ event, at, delay }) => (
              <li
                key={event.id}
                className="flex items-center gap-3 px-5 py-3 hover:bg-accent-50/40 transition-colors"
              >
                <div className="h-10 w-10 rounded-md flex items-center justify-center bg-ink-900 text-white shrink-0">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink-900 truncate">
                    {event.title || tt("Événement")}
                  </div>
                  <div className="text-[11px] text-ink-500 flex items-center gap-2 mt-0.5">
                    <span className="font-mono">
                      {fmtHeure(at.toISOString())}
                    </span>
                    <span>·</span>
                    <span>{fmtDelay(delay)}</span>
                    {event.location && (
                      <>
                        <span>·</span>
                        <span className="truncate">{event.location}</span>
                      </>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ─── Nouveaux emails ─── */}
      <section className="panel overflow-hidden">
        <header className="flex items-center gap-2 px-5 py-4 border-b border-ink-200">
          <span
            className="h-8 w-8 rounded-md flex items-center justify-center text-ink-900 shadow-flat"
            style={{
              background: 'linear-gradient(135deg, #FFE26B 0%, #F5C518 100%)',
            }}
          >
            <Mail className="h-4 w-4" strokeWidth={2.4} />
          </span>
          <div className="flex-1">
            <div className="label-micro">{tt("Nouveaux messages")}</div>
            <div className="font-display text-lg text-ink-900 leading-none">{tt("Emails reçus")}</div>
          </div>
          <button
            onClick={() => navigate('/app/emails')}
            className="btn-outline h-8 text-[11px]"
          >{tt("Ouvrir")}{" "}<ChevronRight className="h-3 w-3" />
          </button>
        </header>

        {emails.length === 0 ? (
          <div className="py-10 text-center">
            <Mail className="h-6 w-6 text-ink-300 mx-auto mb-2" />
            <p className="text-sm text-ink-500">{tt("Aucun email non lu.")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-150">
            {emails.map((email) => (
              <li
                key={email.id}
                onClick={() => navigate('/app/emails')}
                className="flex items-center gap-3 px-5 py-3 hover:bg-accent-50/40 transition-colors cursor-pointer"
              >
                <div
                  className="h-10 w-10 rounded-md flex items-center justify-center text-ink-900 text-[11px] font-bold shrink-0 border border-ink-200 shadow-flat"
                  style={{
                    background:
                      'linear-gradient(135deg, #FFF8D6 0%, #F5C518 100%)',
                  }}
                >
                  {email.sender.split('@')[0].slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink-900 truncate">
                    {email.subject || tt("(sans objet)")}
                  </div>
                  <div className="text-[11px] text-ink-500 truncate mt-0.5">
                    {email.sender} · {fmtHeure(email.timestamp)}
                  </div>
                </div>
                <span className="h-2 w-2 rounded-full bg-accent-500 shrink-0" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}