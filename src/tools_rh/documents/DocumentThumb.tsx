import React from 'react'
import { FileText } from 'lucide-react'

import type { DocumentSummary } from '@/lib/manage_docs'
import { getDocumentTypeMeta } from './constants'

interface DocumentThumbProps {
  doc: DocumentSummary
}

export function DocumentThumb({ doc }: DocumentThumbProps) {
  const meta = getDocumentTypeMeta(doc.type)
  const Icon = meta.icon

  return (
    <div
      className="relative w-full overflow-hidden border-b border-ink-200 bg-ink-50/50"
      style={{
        aspectRatio: '210 / 297',
        maxHeight: 260,
      }}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-paper px-4 text-center">
        <div
          className="flex h-16 w-14 items-center justify-center rounded-lg text-white shadow-flat"
          style={{
            background: meta.gradient,
          }}
        >
          <FileText className="h-7 w-7" />
        </div>

        <span className="max-w-full truncate text-[11px] font-medium text-ink-600">
          {doc.name}
        </span>
      </div>

      <div className="absolute start-2 top-2">
        <span className="inline-flex h-6 items-center gap-1 rounded-md bg-white/95 px-2 text-[11px] font-semibold text-ink-900 shadow-flat">
          <Icon className="h-3 w-3" />
          {meta.label}
        </span>
      </div>
    </div>
  )
}