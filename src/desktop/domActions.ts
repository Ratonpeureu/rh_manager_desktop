import toast from 'react-hot-toast'
import { saveBlobNative, isTauri } from './platform'
import { tt } from '@/i18n/translate';

export const activePane = () => document.querySelector<HTMLElement>('[data-tab-pane][data-active="true"]')

export function findButtonByText(root: ParentNode, labels: string[]): HTMLElement | null {
  const wanted = labels.map((l) => l.toLowerCase())
  const els = Array.from(root.querySelectorAll<HTMLElement>('button, a[role="button"], a.btn-accent, a.btn-primary'))
  return els.find((el) => {
    if ((el as HTMLButtonElement).disabled) return false
    const t = (el.textContent || '').trim().toLowerCase()
    return wanted.some((w) => t === w || t.includes(w))
  }) ?? null
}

/** Attend qu'un bouton portant un des libellés apparaisse dans l'onglet actif puis le clique. */
export function clickWhenAvailable(labels: string[], timeout = 5000) {
  const start = Date.now()
  const tick = () => {
    const pane = activePane()
    const btn = pane && findButtonByText(pane, labels)
    if (btn) { btn.click(); return }
    if (Date.now() - start < timeout) setTimeout(tick, 150)
  }
  setTimeout(tick, 250)
}

export function refreshActiveData(): boolean {
  const pane = activePane()
  const btn = pane && findButtonByText(pane, ['actualiser', 'rafraîchir', 'rafraichir'])
  if (btn) { btn.click(); return true }
  return false
}

const cellText = (el: Element) => ((el as HTMLElement).innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim()

export function tableRows(table: HTMLTableElement): string[][] {
  return Array.from(table.rows).map((r) => Array.from(r.cells).map(cellText))
}

export function rowsToCsv(rows: string[][]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
  return '\uFEFF' + rows.map((r) => r.map(esc).join(';')).join('\r\n')
}

export function findBestTable(): HTMLTableElement | null {
  const pane = activePane()
  if (!pane) return null
  const tables = Array.from(pane.querySelectorAll<HTMLTableElement>('table')).filter((t) => t.rows.length > 1)
  tables.sort((a, b) => b.rows.length - a.rows.length)
  return tables[0] ?? null
}

export async function exportTableCsv(table: HTMLTableElement | null, name = 'export') {
  const t = table ?? findBestTable()
  if (!t) { toast.error(tt("Aucun tableau à exporter sur cette page")); return }
  const blob = new Blob([rowsToCsv(tableRows(t))], { type: 'text/csv;charset=utf-8' })
  const filename = `${name.replace(/[^\w-]+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`
  if (isTauri) {
    const p = await saveBlobNative(blob, filename)
    if (p) toast.success(tt("CSV enregistré"))
  } else {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
  }
}