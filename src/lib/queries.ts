import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { getEmployes, getEmploye } from '@/lib/api_routes/emp_api'
import { getConfigPaie, listRegimes, listReglesPaie } from '@/lib/api_routes/pai_api'
import { congesListTypes, congesTableauDeBord, congesListDemandes } from '@/lib/api_routes/conge_api'
import { discDemandesList } from '@/lib/api_routes/displinaire_api'
import { calendarEventsForMonth } from '@/lib/api_routes/calendar_event_api'

/**
 * Les employés contiennent salaire, pièces d'identité, moyen de paiement… :
 * on NE les écrit PAS sur disque par défaut. Passe à true si tu acceptes ce risque
 * (poste partagé = déconseillé) pour avoir la liste instantanée au lancement.
 */
const PERSIST_EMPLOYEES = false

export const STALE = {
  config: 30 * 60_000, // config paie, régimes, types de congés
  reference: 5 * 60_000, // employés
  ops: 20_000, // pointage, demandes, tableaux de bord
} as const

export const qk = {
  employes: (actifOnly: boolean) => ['employes', 'list', { actifOnly }] as const,
  employe: (id: string) => ['employes', 'detail', id] as const,
  paieConfig: () => ['paie', 'config'] as const,
  regimes: (actifOnly: boolean) => ['paie', 'regimes', { actifOnly }] as const,
  reglesPaie: (actifOnly: boolean) => ['paie', 'regles', { actifOnly }] as const,
  congesTypes: (actifOnly: boolean) => ['conges', 'types', { actifOnly }] as const,
  congesTdb: () => ['conges', 'tableau-de-bord'] as const,
  congesDemandes: (f: object) => ['conges', 'demandes', f] as const,
  discDemandes: (f: object) => ['disciplinaire', 'demandes', f] as const,
  calendar: (y: number, m: number) => ['calendar', y, m] as const,
}

/* ── Référentiels (persistés, staleTime long) ── */
export const paieConfigQuery = () =>
  queryOptions({ queryKey: qk.paieConfig(), queryFn: () => getConfigPaie(), staleTime: STALE.config })

export const regimesQuery = (actifOnly = false) =>
  queryOptions({ queryKey: qk.regimes(actifOnly), queryFn: () => listRegimes(actifOnly), staleTime: STALE.config })

export const reglesPaieQuery = (actifOnly = false) =>
  queryOptions({ queryKey: qk.reglesPaie(actifOnly), queryFn: () => listReglesPaie(actifOnly), staleTime: STALE.config })

export const congesTypesQuery = (actifOnly = true) =>
  queryOptions({ queryKey: qk.congesTypes(actifOnly), queryFn: () => congesListTypes(actifOnly), staleTime: STALE.config })

/* ── Employés (mémoire partagée entre onglets ; disque seulement si PERSIST_EMPLOYEES) ── */
export const employesQuery = (actifOnly = true) =>
  queryOptions({
    queryKey: qk.employes(actifOnly),
    queryFn: () => getEmployes(actifOnly),
    staleTime: STALE.reference,
    meta: { persist: PERSIST_EMPLOYEES },
  })

export const employeQuery = (id: string) =>
  queryOptions({
    queryKey: qk.employe(id),
    queryFn: () => getEmploye(id),
    staleTime: STALE.reference,
    meta: { persist: PERSIST_EMPLOYEES },
  })

/* ── Opérationnel (jamais persisté, staleTime court) ── */
export const congesTableauDeBordQuery = () =>
  queryOptions({
    queryKey: qk.congesTdb(),
    queryFn: () => congesTableauDeBord(),
    staleTime: STALE.ops,
    meta: { persist: false },
  })

type CongesFilters = Parameters<typeof congesListDemandes>[0]
export const congesDemandesQuery = (filters: CongesFilters = {}) =>
  queryOptions({
    queryKey: qk.congesDemandes(filters ?? {}),
    queryFn: () => congesListDemandes(filters),
    staleTime: STALE.ops,
    placeholderData: keepPreviousData, // pas de flash quand on change un filtre
    meta: { persist: false },
  })

type DiscFilters = Parameters<typeof discDemandesList>[0]
export const discDemandesQuery = (filters: DiscFilters = {}) =>
  queryOptions({
    queryKey: qk.discDemandes(filters ?? {}),
    queryFn: () => discDemandesList(filters),
    staleTime: STALE.ops,
    placeholderData: keepPreviousData,
    meta: { persist: false },
  })

export const calendarMonthQuery = (year: number, month: number) =>
  queryOptions({
    queryKey: qk.calendar(year, month),
    queryFn: () => calendarEventsForMonth(year, month),
    staleTime: 60_000,
    meta: { persist: false },
  })