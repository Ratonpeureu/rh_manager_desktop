import { useState, useCallback, useRef, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Scatter, ZAxis, ComposedChart, Line, Cell, Legend,
} from 'recharts'
import {
  Upload, Trash2, Download, BarChart3, TrendingUp, X, FileSpreadsheet,
  Loader2, AlertCircle, Calendar, Sparkles, Search, ChevronLeft, ChevronRight,
  LayoutDashboard, RefreshCw,
} from 'lucide-react'
import { useStore } from '@/tools_rh/lib/store'
import { ExcelReportMeta, ExcelRowsPage, getExcelReportDownloadUrl } from '@/lib/api'
import { Panel, EmptyState } from '@/tools_rh/components/ui/panel'
import { Button } from '@/tools_rh/components/ui/custom-button'
import { Input } from '@/tools_rh/components/ui/form-elements'
import { cn } from '@/tools_rh/lib/utils'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const ACCEPTED = '.csv,.xls,.xlsx'
const PAGE_SIZE = 50

function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString(appLocale(), {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function corrColor(v: number) {
  const abs = Math.min(1, Math.abs(v))
  if (v >= 0) {
    const g = Math.round(16 + (185 - 16) * abs)
    const r = Math.round(255 - (255 - 16) * abs)
    const b = Math.round(255 - (255 - 129) * abs)
    return `rgb(${r}, ${g}, ${b})`
  }
  const r = Math.round(255 - (255 - 220) * abs)
  const g = Math.round(255 - (255 - 38) * abs)
  const b = Math.round(255 - (255 - 38) * abs)
  return `rgb(${r}, ${g}, ${b})`
}

function corrLabel(v: number) {
  const abs = Math.abs(v)
  if (abs >= 0.8) return 'Très forte'
  if (abs >= 0.6) return 'Forte'
  if (abs >= 0.4) return 'Modérée'
  if (abs >= 0.2) return 'Faible'
  return 'Très faible'
}

function colLetter(n: number): string {
  let s = ''; n = n + 1
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

function formatCell(v: any): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return v.toString()
    return v.toFixed(4).replace(/\.?0+$/, '')
  }
  return String(v)
}

function isNumeric(v: any) {
  return typeof v === 'number' && !Number.isNaN(v)
}

// Debounce hook
function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

// ─────────────────────────────────────────────────────────────
//  Grille Excel — pagination SERVEUR
// ─────────────────────────────────────────────────────────────
function ExcelGrid({ reportId, headers, totalRows }: {
  reportId: string
  headers: string[]
  totalRows: number
}) {
  const { loadExcelReportRows } = useStore()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounced(search, 350)
  const [page, setPage] = useState(0)
  const [sortCol, setSortCol] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [data, setData] = useState<ExcelRowsPage | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => { setPage(0) }, [debouncedSearch, sortCol, sortDir])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    loadExcelReportRows(reportId, {
      offset: page * PAGE_SIZE,
      limit: PAGE_SIZE,
      search: debouncedSearch.trim() || undefined,
      sort_col: sortCol || undefined,
      sort_dir: sortDir,
    }).then(res => {
      if (!cancelled && res) setData(res)
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [reportId, page, debouncedSearch, sortCol, sortDir, loadExcelReportRows])

  const total = data?.total ?? totalRows
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const startIdx = page * PAGE_SIZE
  const rows = data?.rows ?? []

  const toggleSort = (h: string) => {
    if (sortCol === h) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortCol(h); setSortDir('asc') }
  }

  return createPortal(
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <Input
            placeholder={tt("Rechercher dans le tableau…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <div className="text-xs text-ink-500 tabular-nums flex items-center gap-2">
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{tt("{{toLocaleString}} ligne(s)", { count: total, toLocaleString: total.toLocaleString(appLocale()) })}{debouncedSearch && data && tt("(sur {{toLocaleString}})", { toLocaleString: data.total_unfiltered.toLocaleString(appLocale()) })}
        </div>
      </div>

      <div className="overflow-auto border-t border-ink-200 relative" style={{ maxHeight: 520 }}>
        {loading && rows.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60 z-40">
            <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
          </div>
        )}

        <table className="border-collapse text-xs w-full" style={{ minWidth: 'max-content' }}>
          <thead>
            <tr className="bg-ink-100 sticky top-0 z-20">
              <th
                className="border border-ink-200 text-ink-500 font-normal text-center sticky start-0 bg-ink-100 z-30"
                style={{ minWidth: 56, width: 56, height: 22 }}
              />
              {headers.map((_, i) => (
                <th
                  key={i}
                  className="border border-ink-200 text-ink-500 font-normal text-center px-2"
                  style={{ minWidth: 140, height: 22 }}
                >
                  {colLetter(i)}
                </th>
              ))}
            </tr>
            <tr className="bg-ink-50 sticky z-20" style={{ top: 22 }}>
              <th
                className="border border-ink-200 text-ink-500 font-medium text-center sticky start-0 bg-ink-50 z-30"
                style={{ minWidth: 56, width: 56, height: 32 }}
              >
                #
              </th>
              {headers.map((h, i) => (
                <th
                  key={i}
                  onClick={() => toggleSort(h)}
                  className="border border-ink-200 px-3 py-1.5 text-start font-semibold text-ink-900 cursor-pointer hover:bg-ink-100 select-none"
                  style={{ minWidth: 140 }}
                  title={tt("Cliquer pour trier")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{h}</span>
                    {sortCol === h && (
                      <span className="text-amber-600">{sortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} className="hover:bg-amber-50/40">
                <td
                  className="border border-ink-200 bg-ink-50 text-ink-500 text-center font-medium sticky start-0 z-10 tabular-nums"
                  style={{ minWidth: 56, width: 56 }}
                >
                  {startIdx + ri + 2}
                </td>
                {headers.map((h, ci) => {
                  const v = row[h]
                  const num = isNumeric(v)
                  return (
                    <td
                      key={ci}
                      className={cn(
                        "border border-ink-200 px-3 py-1.5",
                        num ? "text-end tabular-nums text-ink-900" : "text-start text-ink-700",
                        (v === null || v === undefined || v === '') && "bg-ink-50/40"
                      )}
                      style={{ minWidth: 140 }}
                      title={formatCell(v)}
                    >
                      <div className="truncate" style={{ maxWidth: 280 }}>
                        {formatCell(v)}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={headers.length + 1} className="text-center py-8 text-ink-500">{tt("Aucune ligne ne correspond.")}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 px-4 pb-4">
          <span className="text-xs text-ink-500 tabular-nums">{tt("Page {{v}} / {{totalPages}}", { v: page + 1, totalPages })}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(0)} disabled={page === 0 || loading}>«</Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0 || loading}>
              <ChevronLeft className="h-4 w-4" />{tt("Précédent")}</Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1 || loading}>{tt("Suivant")}<ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1 || loading}>»</Button>
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Viewer
// ─────────────────────────────────────────────────────────────
function ReportViewer({ report, onClose }: { report: ExcelReportMeta; onClose: () => void }) {
  const { headers, analysis } = report
  const { numeric_columns, correlation_matrix, best_pair, all_pairs } = analysis
  const [tab, setTab] = useState<'data' | 'analysis'>('data')

  const pairsRanked = useMemo(
    () => [...all_pairs].sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation)),
    [all_pairs]
  )

  const barData = useMemo(
    () => pairsRanked.slice(0, 10).map(p => ({
      label: `${p.x} ↔ ${p.y}`,
      correlation: Number(p.correlation.toFixed(4)),
    })),
    [pairsRanked]
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-7xl max-h-[94vh] overflow-y-auto bg-white rounded-xl shadow-raise-lg animate-slide-up">
        <div className="sticky top-0 bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between z-30">
          <div className="min-w-0">
            <h2 className="font-serif text-xl text-ink-900 flex items-center gap-2 truncate">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600 shrink-0" />
              {report.name}
            </h2>
            <p className="text-sm text-ink-500 mt-1 truncate">{tt("{{filename}} • {{toLocaleString}} lignes • {{length}} colonnes", { filename: report.filename, toLocaleString: report.total_rows.toLocaleString(appLocale()), length: headers.length })}</p>
          </div>
          <div className="flex items-center gap-2">
            <a href={getExcelReportDownloadUrl(report.id)} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />{tt("Télécharger")}</Button>
            </a>
            <button
              onClick={onClose}
              className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sticky bg-white border-b border-ink-200 px-6 z-20" style={{ top: 73 }}>
          <div className="flex gap-1">
            {([
              { id: 'data', label: tt("Tableau"), icon: FileSpreadsheet },
              { id: 'analysis', label: tt("Analyse"), icon: Sparkles },
            ] as const).map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "px-4 py-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors -mb-px",
                  tab === t.id
                    ? "border-amber-500 text-ink-900"
                    : "border-transparent text-ink-500 hover:text-ink-900"
                )}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {tab === 'data' && (
            <Panel className="p-0 overflow-hidden">
              <ExcelGrid reportId={report.id} headers={headers} totalRows={report.total_rows} />
            </Panel>
          )}

          {tab === 'analysis' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="panel p-4 text-center">
                  <div className="text-3xl font-bold text-ink-900">{report.total_rows}</div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Lignes")}</div>
                </div>
                <div className="panel p-4 text-center">
                  <div className="text-3xl font-bold text-blue-600">{numeric_columns.length}</div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Colonnes numériques")}</div>
                </div>
                <div className="panel p-4 text-center">
                  <div className="text-3xl font-bold text-purple-600">{all_pairs.length}</div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Paires analysées")}</div>
                </div>
                <div className="panel p-4 text-center">
                  <div className={cn(
                    "text-3xl font-bold",
                    best_pair && Math.abs(best_pair.correlation) >= 0.6 ? "text-emerald-600" : "text-amber-600"
                  )}>
                    {best_pair ? best_pair.correlation.toFixed(2) : '—'}
                  </div>
                  <div className="text-xs text-ink-500 mt-1">{tt("Meilleure corrélation")}</div>
                </div>
              </div>

              {best_pair ? (
                <Panel title={tt("Meilleure relation : {{x}} ↔ {{y}}", { x: best_pair.x, y: best_pair.y })} className="overflow-hidden">
                  <div className="flex items-center gap-3 mb-4 text-sm">
                    <span
                      className="px-2 py-0.5 rounded text-xs font-medium"
                      style={{
                        background: corrColor(best_pair.correlation),
                        color: Math.abs(best_pair.correlation) > 0.5 ? 'white' : '#1f1d16'
                      }}
                    >{tt("r = {{toFixed}}", { toFixed: best_pair.correlation.toFixed(4) })}</span>
                    <span className="text-ink-500">{tt("Corrélation {{toLowerCase}}", { toLowerCase: corrLabel(best_pair.correlation).toLowerCase() })}{best_pair.correlation >= 0 ? ' positive' : tt(" négative")}
                    </span>
                  </div>
                  <div className="h-[360px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                        <XAxis type="number" dataKey="x" name={best_pair.x}
                          label={{ value: best_pair.x, position: 'bottom', fill: '#6A6657' }}
                          tick={{ fontSize: 12, fill: '#6A6657' }} />
                        <YAxis type="number" dataKey="y" name={best_pair.y}
                          label={{ value: best_pair.y, angle: -90, position: 'insideLeft', fill: '#6A6657' }}
                          tick={{ fontSize: 12, fill: '#6A6657' }} />
                        <ZAxis range={[40, 40]} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }}
                          contentStyle={{ background: 'white', border: '1px solid #D9D6C6', borderRadius: 8 }} />
                        <Scatter name="Points" data={best_pair.points} fill="#3B82F6" />
                        <Line type="linear" dataKey="y" data={best_pair.trendline}
                          stroke="#F5C518" strokeWidth={2.5} dot={false}
                          isAnimationActive={false} name="Tendance" />
                        <Legend wrapperStyle={{ paddingTop: 10 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
              ) : (
                <Panel>
                  <EmptyState
                    icon={AlertCircle}
                    title={tt("Pas assez de données numériques")}
                    description={tt("Ce fichier ne contient pas au moins deux colonnes numériques exploitables.")}
                  />
                </Panel>
              )}

              {pairsRanked.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Panel title={tt("Top corrélations")} className="overflow-hidden">
                    <div className="h-[340px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={barData} layout="vertical" margin={{ left: 20, right: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E3D6" />
                          <XAxis type="number" domain={[-1, 1]} tick={{ fontSize: 11, fill: '#6A6657' }} />
                          <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 11, fill: '#6A6657' }} />
                          <Tooltip contentStyle={{ background: 'white', border: '1px solid #D9D6C6', borderRadius: 8 }} />
                          <Bar dataKey="correlation" radius={[0, 4, 4, 0]}>
                            {barData.map((entry, i) => <Cell key={i} fill={corrColor(entry.correlation)} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Panel>

                  <Panel title={tt("Matrice de corrélation")} className="overflow-hidden">
                    <div className="overflow-auto max-h-[340px]">
                      <table className="text-xs border-collapse">
                        <thead>
                          <tr>
                            <th className="p-2 sticky top-0 start-0 bg-white z-10"></th>
                            {numeric_columns.map(c => (
                              <th key={c} className="p-2 font-medium text-ink-700 sticky top-0 bg-white" style={{ minWidth: 64 }}>
                                <div className="rotate-[-30deg] origin-left whitespace-nowrap">{c}</div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {numeric_columns.map((row, i) => (
                            <tr key={row}>
                              <th className="p-2 text-start font-medium text-ink-700 sticky start-0 bg-white">{row}</th>
                              {numeric_columns.map((col, j) => {
                                const v = correlation_matrix[i]?.[j] ?? 0
                                return (
                                  <td key={col}
                                    className="p-2 text-center tabular-nums font-medium"
                                    style={{
                                      background: corrColor(v),
                                      color: Math.abs(v) > 0.5 ? 'white' : '#1f1d16',
                                      minWidth: 64,
                                    }}
                                    title={`${row} ↔ ${col} : ${v.toFixed(4)}`}
                                  >
                                    {v.toFixed(2)}
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
    
  )
}

// ─────────────────────────────────────────────────────────────
//  Page principale
// ─────────────────────────────────────────────────────────────
export default function RapportsPage() {
  const {
    excelReports,
    uploadExcelReport,
    loadExcelReport,
    deleteExcelReportAction,
    refresh,
  } = useStore()

  const fileInputRef = useRef<HTMLInputElement>(null)

  const [current, setCurrent] = useState<ExcelReportMeta | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // ✅ FIX 1 : rafraîchit la liste au montage → les rapports persistés s'affichent immédiatement
  useEffect(() => {
    refresh()
  }, [refresh])

  const handleFile = useCallback(async (file: File) => {
    setError(null)
    setUploading(true)
    try {
      const created = await uploadExcelReport(file)
      if (created) {
        const meta = await loadExcelReport(created.id)
        setCurrent(meta || created)
      }
    } catch (e: any) {
      setError(e?.message || tt("Impossible d'importer le fichier"))
    } finally {
      setUploading(false)
    }
  }, [uploadExcelReport, loadExcelReport])

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) handleFile(f)
    e.target.value = ''
  }

  const openReport = async (id: string) => {
    setLoadingId(id)
    try {
      const meta = await loadExcelReport(id)
      if (meta) setCurrent(meta)
    } finally {
      setLoadingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(tt("Supprimer ce rapport ?"))) return
    await deleteExcelReportAction(id)
  }

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try { await refresh() } finally { setRefreshing(false) }
  }, [refresh])

  return (
    <div className="tools-rh-scope">
      <div className="space-y-6 pb-12">
        {/* Header avec bouton retour */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            {/* ✅ FIX 3 : bouton retour vers le tableau de bord */}
            <Link
              to="/app/outils"
              relative="path"
              title={tt("Retour au tableau de bord")}
              className="mt-1 h-10 w-10 rounded-lg flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 border border-ink-200 bg-white transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-serif text-3xl text-ink-900">{tt("Rapports")}</h1>
              <p className="mt-1 text-sm text-ink-500">{tt("Importez un fichier Excel ou CSV — affichage du tableau complet et analyse automatique.")}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />{tt("Rafraîchir")}</Button>
            <Button variant="accent" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading
                ? <><Loader2 className="h-4 w-4 animate-spin" />{tt("Import en cours…")}</>
                : <><Upload className="h-4 w-4" />{tt("Importer un fichier")}</>}
            </Button>
            <input ref={fileInputRef} type="file" accept={ACCEPTED} className="hidden" onChange={onPick} />
          </div>
        </div>

        {/* ✅ FIX 2 : dropzone supprimée (faisait doublon avec le bouton du header) */}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-900">{tt("Échec de l'import")}</p>
              <p className="text-sm text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {excelReports.length === 0 ? (
          <Panel>
            <EmptyState
              icon={BarChart3}
              title={tt("Aucun rapport")}
              description={tt("Importez votre premier fichier Excel pour le visualiser et l'analyser.")}
              action={
                <Button variant="accent" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4" />{tt("Importer un fichier")}</Button>
              }
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {excelReports.map(r => (
              <div key={r.id} className="panel panel-hover p-5 group">
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center text-white"
                    style={{ background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)' }}
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  {r.analysis_summary.best_pair && (
                    <span className="tag">{tt("r = {{toFixed}}", { toFixed: r.analysis_summary.best_pair.correlation.toFixed(2) })}</span>
                  )}
                </div>

                <h3 className="font-semibold text-ink-900 mb-1 truncate" title={r.name}>{r.name}</h3>
                <p className="text-sm text-ink-500 mb-4 truncate">{r.filename}</p>

                <div className="flex items-center gap-4 text-xs text-ink-500 mb-4">
                  <div className="flex items-center gap-1">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>{r.total_rows.toLocaleString(appLocale())} lignes</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatDate(r.created_at)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-ink-100">
                  <Button variant="ghost" size="sm" onClick={() => openReport(r.id)} disabled={loadingId === r.id}>
                    {loadingId === r.id
                      ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      : <TrendingUp className="h-3.5 w-3.5" />}{tt("Voir")}</Button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50"
                    title={tt("Supprimer")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {current && <ReportViewer report={current} onClose={() => setCurrent(null)} />}
      </div>
    </div>
  )
}