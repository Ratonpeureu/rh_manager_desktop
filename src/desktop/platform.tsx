import toast from 'react-hot-toast'
import { isTauri as _isTauri, invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { getCurrentWebview } from '@tauri-apps/api/webview'
import { fetch as tauriFetch } from '@tauri-apps/plugin-http'
import { save } from '@tauri-apps/plugin-dialog'
import { writeFile } from '@tauri-apps/plugin-fs'
import { openUrl, revealItemInDir } from '@tauri-apps/plugin-opener'
import { writeText, readText } from '@tauri-apps/plugin-clipboard-manager'
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification'
import { check } from '@tauri-apps/plugin-updater'
import { relaunch, exit } from '@tauri-apps/plugin-process'
import { API_BASE } from '@/lib/api'
import { tt } from '@/i18n/translate';

export const isTauri = _isTauri()
export const windowLabel = isTauri ? getCurrentWindow().label : 'main'
const w = () => getCurrentWindow()

export const win = {
  minimize: async () => { if (isTauri) await w().minimize() },
  toggleMaximize: async () => { if (isTauri) await w().toggleMaximize() },
  close: async () => { if (isTauri) await w().close() },
  hide: async () => { if (isTauri) await w().hide() },
  isMaximized: async () => (isTauri ? w().isMaximized() : false),
  isFullscreen: async () => (isTauri ? w().isFullscreen() : !!document.fullscreenElement),
  toggleFullscreen: async () => {
    if (isTauri) await w().setFullscreen(!(await w().isFullscreen()))
    else if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  },
  setAlwaysOnTop: async (v: boolean) => { if (isTauri) await w().setAlwaysOnTop(v) },
  onResized: (cb: () => void) => (isTauri ? w().onResized(cb) : Promise.resolve(() => {})),
  quit: async () => { if (isTauri) await exit(0) },
}

export async function applyZoom(z: number) {
  try {
    if (isTauri) await getCurrentWebview().setZoom(z)
    else (document.body.style as any).zoom = String(z)
  } catch {}
}

export const callRust = <T,>(cmd: string, args?: Record<string, unknown>): Promise<T | undefined> =>
  isTauri ? invoke<T>(cmd, args) : Promise.resolve(undefined)

export async function copyText(t: string) {
  try { isTauri ? await writeText(t) : await navigator.clipboard.writeText(t) } catch {}
}
export async function pasteText(): Promise<string> {
  try { return isTauri ? await readText() : await navigator.clipboard.readText() } catch { return '' }
}

export async function openExternal(url: string) {
  try { isTauri ? await openUrl(url) : window.open(url, '_blank', 'noopener') } catch {}
}

/** Toutes les requêtes vers l'API passent par le client HTTP natif : plus aucun problème de CORS. */
export function installTauriFetch() {
  if (!isTauri) return
  const nativeFetch = window.fetch.bind(window)
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url
    if (/^https?:\/\//i.test(url) && !url.startsWith(location.origin)) {
      return tauriFetch(input as any, init as any)
    }
    return nativeFetch(input as any, init)
  }) as typeof window.fetch
}

export async function saveBlobNative(blob: Blob, filename: string): Promise<string | null> {
  const ext = filename.includes('.') ? filename.split('.').pop()! : ''
  const path = await save({
    defaultPath: filename,
    filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : undefined,
  })
  if (!path) return null
  await writeFile(path, new Uint8Array(await blob.arrayBuffer()))
  return path
}

async function handleDownload(a: HTMLAnchorElement) {
  const name = a.getAttribute('download') || 'fichier'
  const t = toast.loading(tt("Préparation du fichier…"))
  try {
    const blob = await (await fetch(a.href)).blob()
    toast.dismiss(t)
    const path = await saveBlobNative(blob, name)
    if (path) {
      toast.custom(
        (tt) => (
          <div className={`flex items-center gap-3 rounded-md border border-ink-200 bg-white px-4 py-3 shadow-raise-lg text-sm ${tt.visible ? 'animate-fade-in' : 'opacity-0'}`}>
            <span className="text-ink-800">{tt("Fichier enregistré")}</span>
            <button className="font-semibold text-accent-700 underline" onClick={() => { revealItemInDir(path); toast.dismiss(tt.id) }}>{tt("Afficher dans le dossier")}</button>
          </div>
        ),
        { duration: 6000 },
      )
    }
  } catch (e: any) {
    toast.error(e?.message || tt("Enregistrement impossible"), { id: t })
  }
}

/** Téléchargements (blob:/data:) → boîte de dialogue « Enregistrer sous » native. + liens externes → navigateur. */
export function installNativeLinks() {
  if (!isTauri) return
  const origClick = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download')) { void handleDownload(this); return }
    return origClick.call(this)
  }

  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      if (a.hasAttribute('download')) { e.preventDefault(); void handleDownload(a); return }
      const href = a.href
      if (/^(mailto|tel):/i.test(href)) { e.preventDefault(); void openUrl(href); return }
      if (/^https?:/i.test(href) && new URL(href).origin !== location.origin) {
        e.preventDefault()
        void openUrl(href)
      }
    },
    true,
  )

  const origOpen = window.open.bind(window)
  window.open = ((url?: string | URL, ...rest: any[]) => {
    const u = url ? String(url) : ''
    if (/^https?:/i.test(u)) { void openUrl(u); return null }
    if (u.startsWith('/api')) { void openUrl(API_BASE + u); return null }
    return origOpen(url as any, ...rest)
  }) as typeof window.open
}

export async function notifyNative(title: string, body: string) {
  if (!isTauri) return
  try {
    let ok = await isPermissionGranted()
    if (!ok) ok = (await requestPermission()) === 'granted'
    if (ok) sendNotification({ title, body })
  } catch {}
}

export async function checkForUpdates(silent = false) {
  if (!isTauri) return
  try {
    const update = await check()
    if (!update) { if (!silent) toast.success(tt("Vous utilisez la dernière version")); return }
    if (window.confirm(tt("La version {{version}} est disponible. Installer maintenant ?", { version: update.version }))) {
      const id = toast.loading(tt("Téléchargement de la mise à jour…"))
      await update.downloadAndInstall()
      toast.success(tt("Mise à jour installée — redémarrage"), { id })
      await relaunch()
    }
  } catch (e: any) {
    if (!silent) toast.error(e?.message || tt("Mise à jour impossible"))
  }
}