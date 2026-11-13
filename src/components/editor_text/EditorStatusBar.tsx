import React from 'react'
import {
  CheckCircle2Icon,
  FileTextIcon,
  SpellCheck2Icon,
} from 'lucide-react'
import { tt } from '@/i18n/translate';

interface EditorStatusBarProps {
  words: number
  characters: number
  statusMessage: string
  pageCount: number
  zoom: number
  spellCheck: boolean
}

export function EditorStatusBar({
  words,
  characters,
  statusMessage,
  pageCount,
  zoom,
  spellCheck,
}: EditorStatusBarProps) {
  return (
    <footer className="editor-status-bar flex min-h-10 shrink-0 items-center justify-between gap-4 border-t border-ink-200/70 bg-paper px-4 text-[11px] text-ink-500">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2Icon size={13} strokeWidth={2.4} />
        </span>

        <span className="truncate font-medium">{statusMessage}</span>
      </div>

      <div className="hidden items-center gap-4 text-ink-500 sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <FileTextIcon size={13} />{tt("Page 1 sur {{pageCount}}", { pageCount })}</span>

        <span className="tabular-nums">{words} mots</span>

        <span className="tabular-nums">{tt("{{characters}} caractères", { characters })}</span>

        <span className="inline-flex items-center gap-1.5">
          <SpellCheck2Icon
            size={13}
            className={spellCheck ? 'text-emerald-600' : 'text-ink-400'}
          />
          {spellCheck ? tt("Correction active") : tt("Correction désactivée")}
        </span>

        <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono font-semibold text-ink-700">
          {zoom}%
        </span>
      </div>
    </footer>
  )
}