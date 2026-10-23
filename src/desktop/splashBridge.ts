import { emit } from '@tauri-apps/api/event'
import { callRust, isTauri, windowLabel } from './platform'

let done = false

/** Envoie un message d'avancement au launcher (fenêtre principale uniquement) */
export async function splashStatus(text: string, progress: number) {
  if (!isTauri || windowLabel !== 'main') return
  try { await emit('splash:status', { text, progress }) } catch {}
}

/** Signale « interface prête » : le launcher se ferme, la fenêtre principale s'affiche */
export function appReady() {
  if (done || !isTauri || windowLabel !== 'main') return
  done = true
  void splashStatus('Prêt', 100)
  requestAnimationFrame(() => setTimeout(() => { void callRust('app_ready') }, 150))
}