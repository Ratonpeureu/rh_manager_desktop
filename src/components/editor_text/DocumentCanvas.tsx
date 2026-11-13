import React, { forwardRef, useEffect } from 'react'
import { tt } from '@/i18n/translate';

export type PageOrientation = 'portrait' | 'landscape'

export type MarginPreset = 'normal' | 'narrow' | 'wide'

interface DocumentCanvasProps {
  html: string
  orientation: PageOrientation
  margins: MarginPreset
  zoom: number
  spellCheck: boolean
  onInput: () => void
  onSelectionChange: () => void
  onFocus: () => void
}

const marginClasses: Record<MarginPreset, string> = {
  normal: 'px-[17mm] py-[14mm]',
  narrow: 'px-[10mm] py-[10mm]',
  wide: 'px-[25mm] py-[20mm]',
}

export const DocumentCanvas = forwardRef<HTMLDivElement, DocumentCanvasProps>(
  function DocumentCanvas(
    {
      html,
      orientation,
      margins,
      zoom,
      spellCheck,
      onInput,
      onSelectionChange,
      onFocus,
    },
    ref,
  ) {
    const pageRef = ref as React.MutableRefObject<HTMLDivElement | null>

    useEffect(() => {
      if (pageRef.current && pageRef.current.innerHTML !== html) {
        pageRef.current.innerHTML = html
      }
    }, [html, pageRef])

    const isLandscape = orientation === 'landscape'

    const pageDimensions = isLandscape
      ? 'w-[297mm] min-h-[210mm]'
      : 'w-[210mm] min-h-[297mm]'

    return (
      <main
        aria-label={tt("Document en cours d’édition")}
        className="editor-canvas flex-1 overflow-auto bg-ink-100 px-3 py-5 sm:px-6 sm:py-7"
      >
        <div
          className="mx-auto origin-top transition-transform duration-200"
          style={{
            width: isLandscape ? '297mm' : '210mm',
            transform: `scale(${zoom / 100})`,
          }}
        >
          <section
            aria-label={tt("Page active du document")}
            className={`document-page relative overflow-hidden bg-white text-ink-900 shadow-raise-lg ${pageDimensions} ${marginClasses[margins]}`}
            data-orientation={orientation}
            data-margins={margins}
          >
            <div className="pointer-events-none absolute start-[8mm] top-[8mm] h-3 w-3 border-s border-t border-ink-200" />
            <div className="pointer-events-none absolute end-[8mm] top-[8mm] h-3 w-3 border-e border-t border-ink-200" />

            <div
              ref={ref}
              contentEditable
              role="textbox"
              aria-multiline="true"
              aria-label={tt("Contenu du document")}
              suppressContentEditableWarning
              spellCheck={spellCheck}
              onInput={onInput}
              onKeyUp={onSelectionChange}
              onMouseUp={onSelectionChange}
              onFocus={onFocus}
              onBlur={onSelectionChange}
              className="office-document min-h-[calc(100%-1px)] cursor-text outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-500"
            />
          </section>

          <section
            aria-label={tt("Page suivante")}
            className={`document-page mt-7 bg-white text-ink-400 shadow-raise ${pageDimensions} ${marginClasses[margins]}`}
          >
            <p className="border-b border-ink-200 pb-2 text-center font-display text-sm font-bold text-ink-700">{tt("Suite du document")}</p>

            <p className="mt-10 text-center text-xs text-ink-400">{tt("Les sauts de page sont visibles à l’impression. Le contenu reste modifiable dans la page active.")}</p>
          </section>
        </div>
      </main>
    )
  },
)