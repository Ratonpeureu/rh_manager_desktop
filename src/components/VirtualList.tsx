import { useRef, type ReactNode, type RefObject } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { motion } from 'framer-motion'

/** Liste en <div> (cartes, lignes custom). Le conteneur DOIT avoir une hauteur bornée. */
export function VirtualList<T>({
  items, renderRow, getKey, rowHeight = 56, overscan = 8, className = '', height = '70vh',
}: {
  items: T[]
  renderRow: (item: T, index: number) => ReactNode
  getKey: (item: T, index: number) => string | number
  rowHeight?: number
  overscan?: number
  className?: string
  height?: string | number
}) {
  const parentRef = useRef<HTMLDivElement>(null)
  const virt = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan,
  })
  return (
    <div ref={parentRef} className={className} style={{ height, overflow: 'auto' }}>
      <div style={{ height: virt.getTotalSize(), position: 'relative', width: '100%' }}>
        {virt.getVirtualItems().map((v) => (
          <div
            key={getKey(items[v.index], v.index)}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: v.size, transform: `translateY(${v.start}px)` }}
          >
            {renderRow(items[v.index], v.index)}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Pour les vrais <table> : on garde <tr> natifs et on compense avec 2 lignes d'espacement.
 *   const scrollRef = useRef<HTMLDivElement>(null)
 *   const { items, padTop, padBottom } = useVirtualRows(rows.length, scrollRef)
 *   <div ref={scrollRef} className="max-h-[70vh] overflow-auto"><table>… <tbody>
 *     {padTop > 0 && <tr style={{ height: padTop }}><td colSpan={N} /></tr>}
 *     {items.map(v => <Row key={rows[v.index].id} row={rows[v.index]} />)}
 *     {padBottom > 0 && <tr style={{ height: padBottom }}><td colSpan={N} /></tr>}
 */
export function useVirtualRows(count: number, scrollRef: RefObject<HTMLElement>, rowHeight = 44, overscan = 8) {
  const virt = useVirtualizer({ count, getScrollElement: () => scrollRef.current, estimateSize: () => rowHeight, overscan })
  const items = virt.getVirtualItems()
  const padTop = items.length ? items[0].start : 0
  const padBottom = items.length ? virt.getTotalSize() - items[items.length - 1].end : 0
  return { items, padTop, padBottom }
}

export const MAX_ANIMATED_ROWS = 50

/** Remplace <motion.tr> : animé jusqu'à 50 lignes, <tr> simple au-delà. */
export function AnimatedRow({
  total, index, children, className, onClick,
}: { total: number; index: number; children: ReactNode; className?: string; onClick?: () => void }) {
  if (total > MAX_ANIMATED_ROWS) return <tr className={className} onClick={onClick}>{children}</tr>
  return (
    <motion.tr
      className={className}
      onClick={onClick}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.02, duration: 0.16 }}
    >
      {children}
    </motion.tr>
  )
}