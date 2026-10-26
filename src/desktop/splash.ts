import { listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/jetbrains-mono/latin-400.css'
const bar = document.getElementById('bar') as HTMLElement
const label = document.getElementById('status') as HTMLElement
const pct = document.getElementById('pct') as HTMLElement
const ver = document.getElementById('ver') as HTMLElement

const STEPS: ReadonlyArray<readonly [number, string]> = [
  [0, 'Démarrage…'],
  [25, 'Chargement de l’interface…'],
  [55, 'Connexion à votre espace…'],
  [80, 'Préparation des onglets…'],
  [96, 'Prêt'],
]

let received = 0
let shown = 0
let forced: string | null = null
const t0 = performance.now()

function frame() {
  const t = (performance.now() - t0) / 1000
  const auto = 88 * (1 - Math.exp(-t / 1.8)) // progression fluide même sans événement
  const goal = Math.max(auto, received)
  shown += (goal - shown) * 0.09
  bar.style.width = shown.toFixed(1) + '%'
  pct.textContent = Math.round(shown) + ' %'
  if (!forced) {
    let s = STEPS[0][1]
    for (const [p, txt] of STEPS) if (shown >= p) s = txt
    label.textContent = s
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

listen<{ text?: string; progress?: number }>('splash:status', (e) => {
  if (typeof e.payload.progress === 'number') received = Math.max(received, e.payload.progress)
  if (e.payload.text) { forced = e.payload.text; label.textContent = e.payload.text }
})
listen('splash:done', () => {
  received = 100
  document.body.classList.add('leaving')
})

invoke<string>('app_version').then((v) => (ver.textContent = 'v' + v)).catch(() => {})