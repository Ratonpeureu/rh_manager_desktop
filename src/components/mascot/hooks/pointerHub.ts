type Listener = (x: number, y: number) => void

/** Un SEUL écouteur pointermove pour toutes les mascottes, limité à ~16 évènements/s. */
const listeners = new Set<Listener>()
let lx = 0
let ly = 0
let timer = 0

function onMove(e: PointerEvent) {
  lx = e.clientX
  ly = e.clientY
  if (timer) return
  timer = window.setTimeout(() => {
    timer = 0
    if (document.hidden) return
    listeners.forEach((l) => l(lx, ly))
  }, 60)
}

export function subscribePointer(l: Listener) {
  if (listeners.size === 0) window.addEventListener('pointermove', onMove, { passive: true })
  listeners.add(l)
  return () => {
    listeners.delete(l)
    if (listeners.size === 0) {
      window.removeEventListener('pointermove', onMove)
      window.clearTimeout(timer)
      timer = 0
    }
  }
}