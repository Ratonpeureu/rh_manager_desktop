export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

const ALIASES: Record<string, string> = {
  ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', ' ': 'Space', Escape: 'Esc',
}

function canon(mods: { mod: boolean; ctrl: boolean; alt: boolean; shift: boolean }, key: string) {
  const parts: string[] = []
  if (mods.mod) parts.push('Mod')
  if (mods.ctrl) parts.push('Ctrl')
  if (mods.alt) parts.push('Alt')
  if (mods.shift) parts.push('Shift')
  parts.push(key)
  return parts.join('+')
}

/** Convertit un KeyboardEvent en combo canonique : Mod+Alt+Shift+Touche. Mod = Ctrl (Win/Linux) ou ⌘ (Mac). */
export function eventToCombo(e: KeyboardEvent): string | null {
  const k = e.key
  if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'Dead'].includes(k)) return null
  const mod = isMac ? e.metaKey : e.ctrlKey
  const ctrl = isMac ? e.ctrlKey : false
  let key: string
  let shift = e.shiftKey
  const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code)
  if (d) {
    key = d[1]
    // AZERTY : Maj+& donne « 1 » → chiffre voulu ; QWERTY : Maj+1 donne « ! » → Maj réel
    shift = e.shiftKey && !/\d/.test(k)
  } else if (k.length === 1) {
    key = k.toUpperCase()
    if (!/[a-z0-9]/i.test(k)) shift = false // symboles : Maj ignoré (=, +, ?, …)
  } else {
    key = ALIASES[k] ?? k
  }
  return canon({ mod, ctrl, alt: e.altKey, shift }, key)
}

export function normalizeCombo(spec: string): string {
  let key: string
  let mods: string
  if (spec.endsWith('++')) { key = '+'; mods = spec.slice(0, -2) }
  else if (spec === '+') { key = '+'; mods = '' }
  else {
    const i = spec.lastIndexOf('+')
    key = i < 0 ? spec : spec.slice(i + 1)
    mods = i < 0 ? '' : spec.slice(0, i)
  }
  const set = new Set(mods.split('+').filter(Boolean))
  const k = key.length === 1 ? key.toUpperCase() : key
  return canon({ mod: set.has('Mod'), ctrl: set.has('Ctrl'), alt: set.has('Alt'), shift: set.has('Shift') }, k)
}

export const splitSpec = (spec?: string) => (spec ? spec.split('|').filter(Boolean).map(normalizeCombo) : [])

export function formatCombo(spec?: string): string {
  if (!spec) return ''
  const first = spec.split('|')[0]
  return normalizeCombo(first)
    .split('+')
    .map((p) => {
      if (p === 'Mod') return isMac ? '⌘' : 'Ctrl'
      if (p === 'Alt') return isMac ? '⌥' : 'Alt'
      if (p === 'Shift') return isMac ? '⇧' : 'Maj'
      if (p === 'Left') return '←'
      if (p === 'Right') return '→'
      if (p === 'Up') return '↑'
      if (p === 'Down') return '↓'
      return p
    })
    .join(isMac ? '' : '+')
}