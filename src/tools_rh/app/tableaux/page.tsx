import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import * as XLSX from 'xlsx'
import {
  Upload, Trash2, Download, FileSpreadsheet, Plus, X, Save,
  Loader2, AlertCircle, Calendar, Search, LayoutDashboard, RefreshCw,
  Pencil, ArrowLeftToLine, ArrowRightToLine, ArrowUpToLine, ArrowDownToLine,
  Table as TableIcon,
} from 'lucide-react'
import { useStore } from '@/tools_rh/lib/store'
import { ExcelReportMeta, getExcelReportDownloadUrl } from '@/lib/api'
import { Panel, EmptyState } from '@/tools_rh/components/ui/panel'
import { Button } from '@/tools_rh/components/ui/custom-button'
import { Input } from '@/tools_rh/components/ui/form-elements'
import { cn } from '@/tools_rh/lib/utils'
import { createPortal } from 'react-dom'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const ACCEPTED = '.csv,.xls,.xlsx'

function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString(appLocale(), {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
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

// Génère un Blob .xlsx à partir d'en-têtes + lignes
function buildXlsxBlob(name: string, headers: string[], rows: (string | number | null)[][]): Blob {
  const aoa: any[][] = [headers, ...rows]
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Feuille1')
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  return new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

function blobToFile(blob: Blob, filename: string): File {
  return new File([blob], filename, { type: blob.type })
}

// ─────────────────────────────────────────────────────────────
//  Spreadsheet Editor — création / édition d'un tableau Excel
// ─────────────────────────────────────────────────────────────
interface EditorState {
  // Si présent → édition d'un rapport existant. Sinon → nouveau tableau.
  existing?: ExcelReportMeta
}

function SpreadsheetEditor({
  state,
  onClose,
  onSaved,
}: {
  state: EditorState
  onClose: () => void
  onSaved: () => void
}) {
  const { uploadExcelReport, updateExcelReportAction, loadExcelReportRows } = useStore()


  const [name, setName] = useState(state.existing?.name || 'Nouveau tableau')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<(string | number | null)[][]>([])
  const [selRow, setSelRow] = useState<number | null>(null)
  const [selCol, setSelCol] = useState<number | null>(null)
  const [editingHeader, setEditingHeader] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isEditing = !!state.existing

  // Initialisation : nouveau tableau OU chargement des lignes existantes
  useEffect(() => {
    if (state.existing) {
      // Charge toutes les lignes (limite raisonnable de 5000 lignes pour édition)
      setLoading(true)
      loadExcelReportRows(state.existing.id, { offset: 0, limit: 5000 })
        .then((res) => {
          const hs = state.existing!.headers
          setHeaders(hs)
          if (res) {
            const rs = res.rows.map((r) => hs.map((h) => (r[h] ?? '') as any))
            setRows(rs.length ? rs : [hs.map(() => '')])
          } else {
            setRows([hs.map(() => '')])
          }
        })
        .catch((e) => setError(e?.message || tt("Impossible de charger les lignes")))
        .finally(() => setLoading(false))
    } else {
      // Tableau vierge : 5 colonnes × 8 lignes
      const initCols = 5
      const initRows = 8
      setHeaders(Array.from({ length: initCols }, (_, i) => `Colonne ${i + 1}`))
      setRows(Array.from({ length: initRows }, () => Array.from({ length: initCols }, () => '')))
    }
  }, [state.existing, loadExcelReportRows])

  // ─── Manipulations de la grille ──────────────────────────
  const updateCell = (ri: number, ci: number, value: string) => {
    setRows((prev) => {
      const next = prev.map((r) => [...r])
      // Tente une conversion numérique si possible
      const trimmed = value.trim()
      if (trimmed !== '' && !isNaN(Number(trimmed)) && /^-?\d*\.?\d+$/.test(trimmed)) {
        next[ri][ci] = Number(trimmed)
      } else {
        next[ri][ci] = value
      }
      return next
    })
  }

  const updateHeader = (ci: number, value: string) => {
    setHeaders((prev) => {
      const next = [...prev]
      next[ci] = value || `Colonne ${ci + 1}`
      return next
    })
  }

  const addRowBelow = (ri?: number) => {
    setRows((prev) => {
      const next = [...prev]
      const insertAt = ri == null ? next.length : ri + 1
      next.splice(insertAt, 0, headers.map(() => ''))
      return next
    })
  }

  const addRowAbove = (ri: number) => {
    setRows((prev) => {
      const next = [...prev]
      next.splice(ri, 0, headers.map(() => ''))
      return next
    })
  }

  const deleteRow = (ri: number) => {
    setRows((prev) => prev.filter((_, i) => i !== ri))
    setSelRow(null)
  }

  const addColAfter = (ci?: number) => {
    const insertAt = ci == null ? headers.length : ci + 1
    setHeaders((prev) => {
      const next = [...prev]
      next.splice(insertAt, 0, `Colonne ${prev.length + 1}`)
      return next
    })
    setRows((prev) => prev.map((r) => {
      const next = [...r]
      next.splice(insertAt, 0, '')
      return next
    }))
  }

  const addColBefore = (ci: number) => {
    setHeaders((prev) => {
      const next = [...prev]
      next.splice(ci, 0, `Colonne ${prev.length + 1}`)
      return next
    })
    setRows((prev) => prev.map((r) => {
      const next = [...r]
      next.splice(ci, 0, '')
      return next
    }))
  }

  const deleteCol = (ci: number) => {
    setHeaders((prev) => prev.filter((_, i) => i !== ci))
    setRows((prev) => prev.map((r) => r.filter((_, i) => i !== ci)))
    setSelCol(null)
  }

  // ─── Sauvegarde côté serveur ─────────────────────────────


  const handleSave = useCallback(async () => {
    setError(null)
    if (!name.trim()) { setError(tt("Le nom du tableau est requis.")); return }
    if (headers.length === 0) { setError(tt("Ajoutez au moins une colonne.")); return }
  
    setSaving(true)
    try {
      const filename = name.endsWith('.xlsx') ? name : `${name}.xlsx`
      const blob = buildXlsxBlob(name, headers, rows)
      const file = blobToFile(blob, filename)
  
      if (isEditing && state.existing) {
        // ✅ Update en place — ID stable
        await updateExcelReportAction(state.existing.id, file, name)
      } else {
        await uploadExcelReport(file, name)
      }
  
      onSaved()
      onClose()
    } catch (e: any) {
      setError(e?.message || tt("Échec de l'enregistrement"))
    } finally {
      setSaving(false)
    }
  }, [name, headers, rows, isEditing, state.existing, uploadExcelReport, updateExcelReportAction, onSaved, onClose])

  // ─── Téléchargement local ────────────────────────────────
  const handleDownloadLocal = () => {
    const filename = name.endsWith('.xlsx') ? name : `${name}.xlsx`
    const blob = buildXlsxBlob(name, headers, rows)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-7xl max-h-[94vh] flex flex-col bg-white rounded-xl shadow-raise-lg animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-ink-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)' }}
            >
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tt("Nom du tableau")}
              className="font-serif text-lg max-w-md"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadLocal} disabled={loading}>
              <Download className="h-4 w-4" />
              .xlsx
            </Button>
            <Button variant="accent" size="sm" onClick={handleSave} disabled={saving || loading}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isEditing ? tt("Mettre à jour") : tt("Enregistrer")}
            </Button>
            <button
              onClick={onClose}
              className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Toolbar lignes/colonnes */}
        <div className="bg-ink-50 border-b border-ink-200 px-6 py-2 flex items-center gap-2 flex-wrap">
          <span className="text-xs text-ink-500 font-medium me-2">{tt("{{length}} col. × {{length2}} lignes", { length: headers.length, length2: rows.length })}</span>

          <div className="h-5 w-px bg-ink-200 mx-1" />

          <Button variant="ghost" size="sm" onClick={() => addRowBelow()}>
            <Plus className="h-3.5 w-3.5" />{" "}{tt("Ligne")}</Button>
          <Button variant="ghost" size="sm" onClick={() => addColAfter()}>
            <Plus className="h-3.5 w-3.5" />{" "}{tt("Colonne")}</Button>

          {selRow !== null && (
            <>
              <div className="h-5 w-px bg-ink-200 mx-1" />
              <span className="text-xs text-ink-500">{tt("Ligne {{v}} :", { v: selRow + 1 })}</span>
              <Button variant="ghost" size="sm" onClick={() => addRowAbove(selRow)}>
                <ArrowUpToLine className="h-3.5 w-3.5" />{" "}{tt("Insérer au-dessus")}</Button>
              <Button variant="ghost" size="sm" onClick={() => addRowBelow(selRow)}>
                <ArrowDownToLine className="h-3.5 w-3.5" />{" "}{tt("Insérer en-dessous")}</Button>
              <button
                onClick={() => deleteRow(selRow)}
                className="px-2 h-8 rounded-md text-xs font-medium text-danger hover:bg-red-50 inline-flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" />{" "}{tt("Supprimer")}</button>
            </>
          )}

          {selCol !== null && (
            <>
              <div className="h-5 w-px bg-ink-200 mx-1" />
              <span className="text-xs text-ink-500">{tt("Colonne {{colLetter}} :", { colLetter: colLetter(selCol) })}</span>
              <Button variant="ghost" size="sm" onClick={() => addColBefore(selCol)}>
                <ArrowLeftToLine className="h-3.5 w-3.5" />{" "}{tt("Insérer à gauche")}</Button>
              <Button variant="ghost" size="sm" onClick={() => addColAfter(selCol)}>
                <ArrowRightToLine className="h-3.5 w-3.5" />{" "}{tt("Insérer à droite")}</Button>
              <Button variant="ghost" size="sm" onClick={() => setEditingHeader(selCol)}>
                <Pencil className="h-3.5 w-3.5" />{" "}{tt("Renommer")}</Button>
              <button
                onClick={() => deleteCol(selCol)}
                className="px-2 h-8 rounded-md text-xs font-medium text-danger hover:bg-red-50 inline-flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" />{" "}{tt("Supprimer")}</button>
            </>
          )}
        </div>

        {error && (
          <div className="px-6 py-3 bg-red-50 border-b border-red-200 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            <span className="text-sm text-red-700">{error}</span>
          </div>
        )}

        {/* Grille éditable */}
        <div className="flex-1 overflow-auto bg-white relative">
          {loading && (
            <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-40">
              <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
            </div>
          )}

          <table className="border-collapse text-xs" style={{ minWidth: 'max-content' }}>
            <thead>
              {/* Lettres de colonnes (A, B, C…) */}
              <tr className="bg-ink-100 sticky top-0 z-20">
                <th
                  className="border border-ink-200 sticky start-0 bg-ink-100 z-30"
                  style={{ minWidth: 56, width: 56, height: 24 }}
                />
                {headers.map((_, ci) => (
                  <th
                    key={ci}
                    onClick={() => { setSelCol(ci); setSelRow(null) }}
                    className={cn(
                      'border border-ink-200 text-center text-ink-500 font-normal px-2 cursor-pointer hover:bg-ink-200/60 select-none',
                      selCol === ci && 'bg-amber-100 text-amber-900'
                    )}
                    style={{ minWidth: 160, height: 24 }}
                  >
                    {colLetter(ci)}
                  </th>
                ))}
              </tr>

              {/* Noms de colonnes (éditables) */}
              <tr className="bg-ink-50 sticky z-20" style={{ top: 24 }}>
                <th
                  className="border border-ink-200 sticky start-0 bg-ink-50 z-30 text-center text-ink-500 font-medium"
                  style={{ minWidth: 56, width: 56, height: 34 }}
                >
                  #
                </th>
                {headers.map((h, ci) => (
                  <th
                    key={ci}
                    className={cn(
                      'border border-ink-200 px-0 font-semibold text-ink-900 text-start',
                      selCol === ci && 'bg-amber-50'
                    )}
                    style={{ minWidth: 160, height: 34 }}
                    onDoubleClick={() => setEditingHeader(ci)}
                    onClick={() => { setSelCol(ci); setSelRow(null) }}
                  >
                    {editingHeader === ci ? (
                      <input
                        autoFocus
                        defaultValue={h}
                        onBlur={(e) => { updateHeader(ci, e.target.value); setEditingHeader(null) }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { (e.target as HTMLInputElement).blur() }
                          if (e.key === 'Escape') setEditingHeader(null)
                        }}
                        className="w-full h-full px-3 py-1.5 bg-white border-2 border-amber-400 outline-none text-ink-900 font-semibold"
                      />
                    ) : (
                      <div className="px-3 py-1.5 truncate cursor-text" title={tt("Double-clic pour renommer")}>
                        {h}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className={cn(selRow === ri && 'bg-amber-50/40')}>
                  <td
                    onClick={() => { setSelRow(ri); setSelCol(null) }}
                    className={cn(
                      'border border-ink-200 bg-ink-50 text-center text-ink-500 font-medium sticky start-0 z-10 cursor-pointer hover:bg-ink-100 tabular-nums select-none',
                      selRow === ri && 'bg-amber-100 text-amber-900'
                    )}
                    style={{ minWidth: 56, width: 56, height: 30 }}
                  >
                    {ri + 1}
                  </td>
                  {headers.map((_, ci) => {
                    const v = row[ci]
                    const isNum = typeof v === 'number'
                    return (
                      <td
                        key={ci}
                        className={cn(
                          'border border-ink-200 p-0',
                          selCol === ci && 'bg-amber-50/60'
                        )}
                        style={{ minWidth: 160, height: 30 }}
                      >
                        <input
                          value={v == null ? '' : String(v)}
                          onChange={(e) => updateCell(ri, ci, e.target.value)}
                          onFocus={() => { setSelRow(ri); setSelCol(ci) }}
                          className={cn(
                            'w-full h-full px-3 py-1.5 bg-transparent outline-none focus:bg-white focus:ring-2 focus:ring-amber-400 focus:ring-inset',
                            isNum ? 'text-end tabular-nums text-ink-900' : 'text-start text-ink-700'
                          )}
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer (raccourcis) */}
        <div className="bg-ink-50 border-t border-ink-200 px-6 py-2 text-xs text-ink-500">{tt("Astuce : clique sur le numéro d'une ligne ou la lettre d'une colonne pour la sélectionner. Double-clic sur un nom de colonne pour le renommer.")}</div>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────────────────────────────────────────────────
//  Page principale
// ─────────────────────────────────────────────────────────────
export default function TableauPage() {
  const {
    excelReports,
    uploadExcelReport,
    loadExcelReport,
    deleteExcelReportAction,
    refresh,
  } = useStore()

  const fileInputRef = useRef<HTMLInputElement>(null)

  const [editor, setEditor] = useState<EditorState | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  // Chargement automatique au montage
  useEffect(() => { refresh() }, [refresh])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return excelReports
    return excelReports.filter(r =>
      r.name.toLowerCase().includes(q) || r.filename.toLowerCase().includes(q)
    )
  }, [excelReports, search])

  const handleImport = useCallback(async (file: File) => {
    setError(null)
    setUploading(true)
    try {
      await uploadExcelReport(file, file.name.replace(/\.(csv|xlsx?|XLSX?)$/, ''))
      await refresh()
    } catch (e: any) {
      setError(e?.message || tt("Impossible d'importer le fichier"))
    } finally {
      setUploading(false)
    }
  }, [uploadExcelReport, refresh])

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) handleImport(f)
    e.target.value = ''
  }

  const openEditor = async (id: string) => {
    setLoadingId(id)
    try {
      const meta = await loadExcelReport(id)
      if (meta) setEditor({ existing: meta })
    } finally {
      setLoadingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm(tt("Supprimer ce tableau ?"))) return
    await deleteExcelReportAction(id)
  }

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try { await refresh() } finally { setRefreshing(false) }
  }, [refresh])

  return (
    <div className="tools-rh-scope">
      <div className="space-y-6 pb-12">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <Link
              to="/app/outils"
              relative="path"
              title={tt("Retour au tableau de bord")}
              className="mt-1 h-10 w-10 rounded-lg flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100 border border-ink-200 bg-white transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="font-serif text-3xl text-ink-900">{tt("Tableaux Excel")}</h1>
              <p className="mt-1 text-sm text-ink-500">{tt("Créez, éditez et sauvegardez vos tableaux. Importez un fichier existant pour le modifier.")}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />{tt("Rafraîchir")}</Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading
                ? <><Loader2 className="h-4 w-4 animate-spin" />{tt("Import…")}</>
                : <><Upload className="h-4 w-4" />{tt("Importer")}</>}
            </Button>
            <Button variant="accent" onClick={() => setEditor({})}>
              <Plus className="h-4 w-4" />{tt("Nouveau tableau")}</Button>
            <input ref={fileInputRef} type="file" accept={ACCEPTED} className="hidden" onChange={onPick} />
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-900">{tt("Erreur")}</p>
              <p className="text-sm text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Recherche */}
        {excelReports.length > 0 && (
          <div className="relative max-w-md">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tt("Rechercher un tableau…")}
              className="ps-9"
            />
          </div>
        )}

        {/* Liste */}
        {excelReports.length === 0 ? (
          <Panel>
            <EmptyState
              icon={TableIcon}
              title={tt("Aucun tableau")}
              description={tt("Créez votre premier tableau ou importez un fichier Excel existant.")}
              action={
                <div className="flex items-center gap-2">
                  <Button variant="accent" onClick={() => setEditor({})}>
                    <Plus className="h-4 w-4" />{tt("Nouveau tableau")}</Button>
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="h-4 w-4" />{tt("Importer")}</Button>
                </div>
              }
            />
          </Panel>
        ) : filtered.length === 0 ? (
          <Panel>
            <EmptyState
              icon={Search}
              title={tt("Aucun résultat")}
              description={tt("Aucun tableau ne correspond à « {{search}} ».", { search })}
            />
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(r => (
              <div key={r.id} className="panel panel-hover p-5 group">
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center text-white"
                    style={{ background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)' }}
                  >
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <span className="tag">{r.headers.length} col.</span>
                </div>

                <h3 className="font-semibold text-ink-900 mb-1 truncate" title={r.name}>{r.name}</h3>
                <p className="text-sm text-ink-500 mb-4 truncate">{r.filename}</p>

                <div className="flex items-center gap-4 text-xs text-ink-500 mb-4">
                  <div className="flex items-center gap-1">
                    <TableIcon className="h-3.5 w-3.5" />
                    <span>{r.total_rows.toLocaleString(appLocale())} lignes</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{formatDate(r.created_at)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-ink-100">
                  <Button variant="ghost" size="sm" onClick={() => openEditor(r.id)} disabled={loadingId === r.id}>
                    {loadingId === r.id
                      ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      : <Pencil className="h-3.5 w-3.5" />}{tt("Éditer")}</Button>
                  <div className="flex items-center gap-1">
                    <a href={getExcelReportDownloadUrl(r.id)} target="_blank" rel="noreferrer">
                      <button
                        className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-ink-900 hover:bg-ink-100"
                        title={tt("Télécharger")}
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </a>
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="h-8 w-8 rounded-md flex items-center justify-center text-ink-500 hover:text-danger hover:bg-red-50"
                      title={tt("Supprimer")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Editor modal */}
        {editor && (
          <SpreadsheetEditor
            state={editor}
            onClose={() => setEditor(null)}
            onSaved={() => refresh()}
          />
        )}
      </div>
    </div>
  )
}