import { api, ApiError } from '@/lib/api'
import { notifNonLuesCount } from '@/lib/api_routes/notif_api'
import { rhEmailsUnreadCount } from '@/lib/api_routes/email_api'

export interface BadgesAggregate {
  notifs: number | null
  mails: number | null
  conges_en_attente?: number | null
  demandes_en_attente?: number | null
  evenements_8h?: number | null
}

let aggregateAvailable = true

/** GET /api/badges (1 requête) avec repli automatique sur les 2 appels historiques si la route n'est pas déployée. */
export async function fetchBadges(): Promise<BadgesAggregate> {
  if (aggregateAvailable) {
    try {
      return await api('/api/badges', { rawJson: true })
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 405)) aggregateAvailable = false
      else throw e
    }
  }
  const [n, m] = await Promise.all([
    notifNonLuesCount().catch(() => null),
    rhEmailsUnreadCount().catch(() => null),
  ])
  return { notifs: n?.non_lues ?? null, mails: m?.unread ?? null }
}