import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BarChart3,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  Receipt,
  Search,
  UserSquare2,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import { useStore } from '@/tools_rh/lib/store'
import {
  listDocuments,
  type DocumentSummary as Document,
} from '@/lib/manage_docs'
import { Panel, EmptyState } from '@/tools_rh/components/ui/panel'
import { Button } from '@/tools_rh/components/ui/custom-button'
import { Input } from '@/tools_rh/components/ui/form-elements'

import DocumentsPage from '../app/documents/page'
import DocumentsRhPage from '../app/documents-rh/page'
import FormulairesPage from '../app/formulaires/page'
import RapportsPage from '../app/rapports/page'
import TableauxPage from '../app/tableaux/page'
import SuiviDistribution from './SuiviDistribution'
import DocumentsAgentsPage from './DocumentsAgentsPage'

type Tab =
  | 'overview'
  | 'documents'
  | 'documents-rh'
  | 'formulaires'
  | 'rapports'
  | 'tableaux'
  | 'suivit_dist'
  | 'documents-agents'

interface DocumentTypeMeta {
  label: string
  icon: LucideIcon
  gradient: string
  solid: string
  color: string
}

interface DocumentStatusMeta {
  label: string
  class: string
}

const TYPE_META: Record<string, DocumentTypeMeta> = {
  facture: {
    label: 'Facture',
    icon: Receipt,
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    solid: '#10B981',
    color: 'text-emerald-700',
  },
  cv: {
    label: 'CV',
    icon: UserSquare2,
    gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
    solid: '#3B82F6',
    color: 'text-blue-700',
  },
  paye: {
    label: 'Fiche de paie',
    icon: Wallet,
    gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
    solid: '#8B5CF6',
    color: 'text-violet-700',
  },
  document: {
    label: 'Document',
    icon: FileText,
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    solid: '#F59E0B',
    color: 'text-amber-700',
  },
  formulaire: {
    label: 'Formulaire',
    icon: FileText,
    gradient: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)',
    solid: '#EC4899',
    color: 'text-pink-700',
  },
  rapport: {
    label: 'Rapport',
    icon: BarChart3,
    gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)',
    solid: '#64748B',
    color: 'text-slate-700',
  },
}

const STATUS_META: Record<string, DocumentStatusMeta> = {
  draft: {
    label: 'Brouillon',
    class: 'tag',
  },
  validated: {
    label: 'Validé',
    class: 'tag-success',
  },
  archived: {
    label: 'Archivé',
    class: 'tag',
  },
}

function getDocumentTypeMeta(
  type: string | null | undefined,
): DocumentTypeMeta {
  return TYPE_META[type ?? ''] ?? TYPE_META.document
}

function getDocumentStatusMeta(
  status: string | null | undefined,
): DocumentStatusMeta {
  return (
    STATUS_META[status ?? ''] ?? {
      label: status || '—',
      class: 'tag',
    }
  )
}

function formatDate(dateValue: string | null | undefined): string {
  if (!dateValue) {
    return '—'
  }

  const date = new Date(dateValue)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getDateTimestamp(dateValue: string | null | undefined): number {
  if (!dateValue) {
    return 0
  }

  const timestamp = new Date(dateValue).getTime()

  return Number.isNaN(timestamp) ? 0 : timestamp
}

function formatSize(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || bytes <= 0) {
    return '0 B'
  }

  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface QuickStatCardProps {
  label: string
  value: number | string
  sub?: string
  Icon: LucideIcon
  gradient: string
  solid: string
  delay?: number
  href?: string
}

function QuickStatCard({
  label,
  value,
  sub,
  Icon,
  gradient,
  solid,
  delay = 0,
  href,
}: QuickStatCardProps) {
  const content = (
    <div
      className="group relative overflow-hidden rounded-2xl border border-ink-200/70 bg-paper p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-raise-lg animate-slide-up"
      style={{
        animationDelay: `${delay}ms`,
        animationFillMode: 'both',
        boxShadow:
          '0 1px 0 rgba(255,255,255,.6) inset, 0 8px 18px -10px rgba(40,30,5,.18)',
      }}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(circle, ${solid}55 0%, transparent 70%)`,
        }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-ink-500">
            {label}
          </p>

          <p className="mt-2 text-4xl font-black leading-none tracking-tight text-ink-900 tabular-nums">
            {value}
          </p>

          {sub && (
            <p className="mt-1.5 text-xs text-ink-500">
              {sub}
            </p>
          )}
        </div>

        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-raise transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
          style={{
            background: gradient,
            boxShadow: `0 8px 20px -6px ${solid}80`,
          }}
        >
          <Icon className="h-6 w-6" strokeWidth={2.4} />
        </div>
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 h-1 opacity-70 transition-opacity group-hover:opacity-100"
        style={{
          background: gradient,
        }}
      />
    </div>
  )

  return href ? <Link to={href}>{content}</Link> : content
}

interface RecentDocRowProps {
  doc: Document
  onView: () => void
}

function RecentDocRow({
  doc,
  onView,
}: RecentDocRowProps) {
  const meta = getDocumentTypeMeta(doc.type)
  const status = getDocumentStatusMeta(doc.status)
  const Icon = meta.icon

  return (
    <div className="group flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-ink-50 animate-fade-in">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white shadow-flat"
        style={{
          background: meta.gradient,
        }}
      >
        <Icon className="h-5 w-5" strokeWidth={2} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">
          {doc.name || 'Document sans nom'}
        </p>

        <p className="text-[11px] text-ink-500">
          {meta.label} · {formatDate(doc.date_modified)} ·{' '}
          {formatSize(doc.size)}
        </p>
      </div>

      <span className={status.class}>{status.label}</span>

      <button
        type="button"
        onClick={onView}
        className="flex h-8 w-8 items-center justify-center rounded-md text-ink-500 opacity-0 transition-all hover:bg-ink-100 hover:text-ink-900 group-hover:opacity-100"
        aria-label={`Voir ${doc.name}`}
        title="Voir le document"
      >
        <Eye className="h-4 w-4" />
      </button>
    </div>
  )
}

export default function DashboardContent() {
  const { forms, reports } = useStore()

  const [documents, setDocuments] = useState<Document[]>([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentsError, setDocumentsError] = useState<string | null>(null)

  const [tab, setTab] = useState<Tab>('overview')
  const [search, setSearch] = useState('')

  const refreshDocuments = useCallback(async () => {
    setDocumentsLoading(true)
    setDocumentsError(null)

    try {
      const response = await listDocuments()
      setDocuments(Array.isArray(response) ? response : [])
    } catch (caughtError) {
      setDocuments([])

      setDocumentsError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Impossible de charger les documents.',
      )
    } finally {
      setDocumentsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshDocuments()
  }, [refreshDocuments])

  const stats = useMemo(() => {
    return {
      total: documents.length,
      factures: documents.filter(
        (document) => document.type === 'facture',
      ).length,
      cv: documents.filter((document) => document.type === 'cv')
        .length,
      payes: documents.filter((document) => document.type === 'paye')
        .length,
      documentsRh: documents.filter(
        (document) => document.type === 'document',
      ).length,
      validated: documents.filter(
        (document) => document.status === 'validated',
      ).length,
      draft: documents.filter(
        (document) => document.status === 'draft',
      ).length,
      forms: forms.length,
      reports: reports.length,
    }
  }, [documents, forms, reports])

  const recentDocs = useMemo(() => {
    return [...documents]
      .sort(
        (first, second) =>
          getDateTimestamp(second.date_modified) -
          getDateTimestamp(first.date_modified),
      )
      .slice(0, 8)
  }, [documents])

  const filteredDocs = useMemo(() => {
    if (!search.trim()) {
      return recentDocs
    }

    const query = search.trim().toLowerCase()

    return documents
      .filter((document) => {
        const name = document.name?.toLowerCase() ?? ''
        const category = document.category?.toLowerCase() ?? ''
        const tags = Array.isArray(document.tags) ? document.tags : []

        return (
          name.includes(query) ||
          category.includes(query) ||
          tags.some((tag) => tag.toLowerCase().includes(query))
        )
      })
      .sort(
        (first, second) =>
          getDateTimestamp(second.date_modified) -
          getDateTimestamp(first.date_modified),
      )
      .slice(0, 8)
  }, [documents, recentDocs, search])

  const chartData = useMemo(() => {
    const byType = documents.reduce<Record<string, number>>(
      (counts, document) => {
        const type = document.type || 'document'

        counts[type] = (counts[type] ?? 0) + 1

        return counts
      },
      {},
    )

    return Object.entries(byType).map(([type, count]) => {
      const meta = getDocumentTypeMeta(type)

      return {
        type,
        label: meta.label,
        count,
        color: meta.solid,
      }
    })
  }, [documents])

  const quickTools: Array<{
    tab: Tab
    label: string
    icon: LucideIcon
  }> = [
    {
      tab: 'overview',
      label: 'Tableau de bord',
      icon: Activity,
    },
    {
      tab: 'documents',
      label: 'Tous les documents',
      icon: FolderOpen,
    },
    {
      tab: 'documents-rh',
      label: 'Documents RH',
      icon: FileText,
    },
    {
      tab: 'documents-agents',
      label: 'Dossiers agents',
      icon: Users,
    },
    {
      tab: 'formulaires',
      label: 'Formulaires',
      icon: FileText,
    },
    {
      tab: 'rapports',
      label: 'Rapports',
      icon: BarChart3,
    },
    {
      tab: 'tableaux',
      label: 'Tableaux Excel',
      icon: Download,
    },
    {
      tab: 'suivit_dist',
      label: 'Suivit Distribution',
      icon: Activity,
    },
  ]

  return (
    <div className="tools-rh-scope">
      <div className="relative space-y-6 pb-16 animate-fade-in">
        <div className="panel flex flex-wrap gap-1 p-2 animate-slide-up">
          {quickTools.map((tool) => (
            <TabBtn
              key={tool.tab}
              active={tab === tool.tab}
              onClick={() => setTab(tool.tab)}
              icon={tool.icon}
              label={tool.label}
            />
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-6">
            <header
              className="relative overflow-hidden panel animate-slide-up"
              style={{
                background:
                  'linear-gradient(135deg, #FFFDF2 0%, #FFFFFF 55%, #FFFDF2 100%)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-50"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(15,14,10,0.06) 1px, transparent 1px)',
                  backgroundSize: '14px 14px',
                }}
              />

              <div
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(245,197,24,0.3) 0%, transparent 70%)',
                }}
              />

              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-accent-400 via-accent-500 to-transparent" />

              <div className="relative flex flex-wrap items-end justify-between gap-6 px-6 py-6 lg:px-8">
                <div>
                  <div className="label-micro mb-3 flex items-center gap-2">
                    <Activity className="h-3 w-3 text-accent-600" />
                    Gestion documentaire RH · Vue d&apos;ensemble
                  </div>

                  <h1 className="font-serif text-4xl leading-[1.05] tracking-tight text-ink-900 md:text-5xl">
                    Tableau de bord{' '}
                    <em className="relative inline-block not-italic">
                      <span className="relative z-10 text-gradient-y">
                        documentaire
                      </span>

                      <span
                        className="absolute bottom-1 left-0 right-0 -z-0 h-3 rounded-sm"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(245,197,24,0.4) 0%, rgba(245,197,24,0.15) 100%)',
                        }}
                      />
                    </em>
                  </h1>

                  <p className="mt-2 max-w-xl text-sm text-ink-600">
                    Gérez vos factures, CV, fiches de paie et documents
                    administratifs depuis un seul endroit.
                  </p>
                </div>

                <div className="flex gap-2">
                  <Link to="documents">
                    <Button variant="outline">
                      <FolderOpen className="h-4 w-4" />
                      Voir tout
                    </Button>
                  </Link>

                  <Link to="documents?new=true">
                    <Button variant="accent">
                      <Plus className="h-4 w-4" />
                      Nouveau document
                    </Button>
                  </Link>
                </div>
              </div>
            </header>

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <QuickStatCard
                label="Total documents"
                value={stats.total}
                sub={`${stats.validated} validés`}
                Icon={FolderOpen}
                gradient="linear-gradient(135deg, #F5C518 0%, #B88800 100%)"
                solid="#F5C518"
                delay={0}
                href="documents"
              />

              <QuickStatCard
                label="Factures"
                value={stats.factures}
                Icon={Receipt}
                gradient="linear-gradient(135deg, #34D399 0%, #059669 100%)"
                solid="#10B981"
                delay={50}
                href="factures"
              />

              <QuickStatCard
                label="CV & Candidats"
                value={stats.cv}
                Icon={UserSquare2}
                gradient="linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)"
                solid="#3B82F6"
                delay={100}
                href="cv"
              />

              <QuickStatCard
                label="Fiches de paie"
                value={stats.payes}
                Icon={Wallet}
                gradient="linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)"
                solid="#8B5CF6"
                delay={150}
                href="payes"
              />
            </section>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <Panel
                  title="Documents récents"
                  subtitle="Dernières modifications"
                  action={
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />

                        <Input
                          value={search}
                          onChange={(event) =>
                            setSearch(event.target.value)
                          }
                          placeholder="Rechercher..."
                          className="h-9 w-48 pl-9"
                        />
                      </div>

                      <Link to="documents">
                        <Button variant="ghost" size="sm">
                          Voir tout
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  }
                >
                  {documentsLoading ? (
                    <div className="flex items-center justify-center py-12 text-sm text-ink-500">
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Chargement des documents…
                    </div>
                  ) : documentsError ? (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {documentsError}
                    </div>
                  ) : filteredDocs.length === 0 ? (
                    <EmptyState
                      icon={FileText}
                      title="Aucun document"
                      description="Commencez par ajouter vos premiers documents."
                      action={
                        <Link to="documents?new=true">
                          <Button variant="accent">
                            <Plus className="h-4 w-4" />
                            Ajouter un document
                          </Button>
                        </Link>
                      }
                    />
                  ) : (
                    <div className="space-y-1">
                      {filteredDocs.map((document) => (
                        <RecentDocRow
                          key={document.id}
                          doc={document}
                          onView={() => undefined}
                        />
                      ))}
                    </div>
                  )}
                </Panel>
              </div>

              <div>
                <Panel title="Répartition par type">
                  <div className="space-y-3">
                    {chartData.map((item) => {
                      const percentage =
                        stats.total > 0
                          ? Math.round(
                              (item.count / stats.total) * 100,
                            )
                          : 0

                      return (
                        <div key={item.type} className="group">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-sm font-medium text-ink-700">
                              {item.label}
                            </span>

                            <span className="text-sm font-semibold text-ink-900">
                              {item.count}
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                            <div
                              className="h-full rounded-full transition-all duration-500 group-hover:opacity-80"
                              style={{
                                width: `${percentage}%`,
                                background: `linear-gradient(90deg, ${item.color} 0%, ${item.color}99 100%)`,
                              }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="divider-y" />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-ink-900">
                        {stats.validated}
                      </div>

                      <div className="text-xs text-ink-500">
                        Validés
                      </div>
                    </div>

                    <div className="text-center">
                      <div className="text-2xl font-bold text-ink-900">
                        {stats.draft}
                      </div>

                      <div className="text-xs text-ink-500">
                        Brouillons
                      </div>
                    </div>
                  </div>
                </Panel>
              </div>
            </div>
          </div>
        )}

        {tab === 'documents' && <DocumentsPage />}
        {tab === 'documents-rh' && <DocumentsRhPage />}
        {tab === 'documents-agents' && <DocumentsAgentsPage />}
        {tab === 'formulaires' && <FormulairesPage />}
        {tab === 'rapports' && <RapportsPage />}
        {tab === 'tableaux' && <TableauxPage />}
        {tab === 'suivit_dist' && <SuiviDistribution />}
      </div>
    </div>
  )
}

interface TabBtnProps {
  active: boolean
  onClick: () => void
  icon: LucideIcon
  label: string
}

function TabBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: TabBtnProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-all sm:flex-initial"
      style={{
        background: active
          ? 'linear-gradient(135deg, #FFFDF2 0%, #FFF8D6 100%)'
          : 'transparent',
        border: active
          ? '1px solid #F5C518'
          : '1px solid transparent',
        color: active ? '#0F0E0A' : '#494638',
        boxShadow: active
          ? '0 2px 8px -2px rgba(245,197,24,0.35)'
          : undefined,
      }}
    >
      <Icon className="h-4 w-4" strokeWidth={2.4} />
      {label}
    </button>
  )
}