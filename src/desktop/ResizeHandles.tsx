import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { isTauri, win } from './platform'

type Dir = 'East' | 'North' | 'NorthEast' | 'NorthWest' | 'South' | 'SouthEast' | 'SouthWest' | 'West'

const E = 4   // épaisseur des bords
const C = 10  // taille des coins

const HANDLES: { dir: Dir; style: CSSProperties }[] = [
  { dir: 'North',     style: { top: 0, left: C, right: C, height: E, cursor: 'ns-resize' } },
  { dir: 'South',     style: { bottom: 0, left: C, right: C, height: E, cursor: 'ns-resize' } },
  { dir: 'West',      style: { left: 0, top: C, bottom: C, width: E, cursor: 'ew-resize' } },
  { dir: 'East',      style: { right: 0, top: C, bottom: C, width: E, cursor: 'ew-resize' } },
  { dir: 'NorthWest', style: { top: 0, left: 0, width: C, height: C, cursor: 'nwse-resize' } },
  { dir: 'NorthEast', style: { top: 0, right: 0, width: C, height: C, cursor: 'nesw-resize' } },
  { dir: 'SouthWest', style: { bottom: 0, left: 0, width: C, height: C, cursor: 'nesw-resize' } },
  { dir: 'SouthEast', style: { bottom: 0, right: 0, width: C, height: C, cursor: 'nwse-resize' } },
]

export function ResizeHandles() {
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    if (!isTauri) return
    let un: (() => void) | undefined
    const sync = async () => setLocked((await win.isMaximized()) || (await win.isFullscreen()))
    sync()
    win.onResized(sync).then((u) => (un = u))
    return () => un?.()
  }, [])

  if (!isTauri || locked) return null
  return (
    <>
      {HANDLES.map((h) => (
        <div
          key={h.dir}
          className="fixed z-[2000]"
          style={h.style}
          onMouseDown={(e) => {
            if (e.button !== 0) return
            e.preventDefault()
            void getCurrentWindow().startResizeDragging(h.dir)
          }}
        />
      ))}
    </>
  )
}