import { useEffect, useRef, useState } from 'react'
import { Loader2, AlertCircle } from 'lucide-react'
import { API_BASE, getToken } from '@/lib/api'
import { tt } from '@/i18n/translate';

interface OnlyOfficeConfig {
  config: Record<string, any>
  onlyoffice_url: string
  filename: string
}

interface OnlyOfficeEditorProps {
  docId: string
  height?: string
  /**
   * Appelé quand OnlyOffice signale que toutes les modifications ont été
   * sauvegardées côté serveur (autosave / forcesave / "Save As").
   * Permet à la liste parente de se rafraîchir.
   */
  onSaved?: () => void
}

export function OnlyOfficeEditor({ docId, height = '70vh', onSaved }: OnlyOfficeEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<any>(null)
  const onSavedRef = useRef(onSaved)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const scriptLoadedRef = useRef(false)

  // Garder la dernière référence à onSaved sans relancer l'init de l'éditeur
  useEffect(() => {
    onSavedRef.current = onSaved
  }, [onSaved])

  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        // 1. Récupérer la config depuis le backend
        const token = getToken()
        const res = await fetch(`${API_BASE}/api/documents/${docId}/onlyoffice-config`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: 'include',
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.detail || tt("Erreur {{status}}", { status: res.status }))
        }
        const { config, onlyoffice_url }: OnlyOfficeConfig = await res.json()
        if (cancelled) return

        // 2. Charger le script OnlyOffice si pas encore chargé
        const scriptSrc = `${onlyoffice_url}/web-apps/apps/api/documents/api.js`
        if (!scriptLoadedRef.current && !document.querySelector(`script[src="${scriptSrc}"]`)) {
          await new Promise<void>((resolve, reject) => {
            const s = document.createElement('script')
            s.src = scriptSrc
            s.onload = () => resolve()
            s.onerror = () => reject(new Error(tt("Impossible de charger OnlyOffice")))
            document.head.appendChild(s)
          })
        }
        scriptLoadedRef.current = true

        if (cancelled || !containerRef.current) return

        // 3. Détruire l'instance précédente si elle existe
        if (editorRef.current?.destroyEditor) {
          try { editorRef.current.destroyEditor() } catch {}
          editorRef.current = null
        }

        // 4. Créer l'éditeur
        const DocsAPI = (window as any).DocsAPI
        if (!DocsAPI) throw new Error(tt("DocsAPI non disponible"))

        editorRef.current = new DocsAPI.DocEditor(containerRef.current.id, {
          ...config,
          events: {
            onDocumentReady: () => {
              if (!cancelled) setState('ready')
            },

            // ✅ Déclenché à chaque changement d'état de sauvegarde.
            // e.data === true  → modifs en cours, non encore sauvegardées
            // e.data === false → toutes les modifs sont sauvegardées côté serveur
            //                    (autosave / forcesave / fermeture)
            onDocumentStateChange: (e: any) => {
              if (cancelled) return
              if (e?.data === false) {
                onSavedRef.current?.()
              }
            },

            // ✅ Déclenché quand l'utilisateur fait "Enregistrer sous"
            onRequestSaveAs: () => {
              if (!cancelled) onSavedRef.current?.()
            },

            // ✅ Déclenché juste avant la fermeture de l'éditeur — utile
            // pour garantir un dernier refresh côté liste.
            onRequestClose: () => {
              if (!cancelled) onSavedRef.current?.()
            },

            onError: (event: any) => {
              console.error('[OnlyOffice] error', event)
            },

            onWarning: (event: any) => {
              console.warn('[OnlyOffice] warning', event)
            },
          },
          width: '100%',
          height: height,
        })
      } catch (e: any) {
        if (!cancelled) {
          setError(e.message || tt("Erreur inconnue"))
          setState('error')
        }
      }
    }

    init()

    return () => {
      cancelled = true
      // Nettoyage à la destruction du composant
      setTimeout(() => {
        if (editorRef.current?.destroyEditor) {
          try { editorRef.current.destroyEditor() } catch {}
          editorRef.current = null
        }
      }, 100)
    }
  }, [docId, height])

  const containerId = `onlyoffice-editor-${docId}`

  return (
    <div
      className="relative rounded-md border border-ink-200 bg-white overflow-hidden"
      style={{ height }}
    >
      {state === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-ink-50 z-10">
          <div className="flex flex-col items-center gap-3 text-ink-500">
            <Loader2 className="h-7 w-7 animate-spin text-accent-500" />
            <span className="text-sm">{tt("Chargement de l'éditeur…")}</span>
          </div>
        </div>
      )}

      {state === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-50 z-10">
          <div className="flex flex-col items-center gap-3 text-red-600 px-6 text-center max-w-md">
            <AlertCircle className="h-7 w-7" />
            <span className="text-sm font-medium">{error}</span>
            <span className="text-xs text-red-400">{tt("Vérifiez que OnlyOffice Document Server est accessible et que la route")}{" "}<code className="font-mono">/onlyoffice-download</code>{" "}{tt("est exposée.")}</span>
          </div>
        </div>
      )}

      {/* Le div doit toujours exister dans le DOM pour que DocsAPI puisse s'y attacher */}
      <div
        id={containerId}
        ref={containerRef}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
}