import React, { useEffect, useMemo, useRef, useState } from 'react'
import mammoth from 'mammoth'
import { FileWarningIcon, InfoIcon, XIcon } from 'lucide-react'

import {
  CommentsPanel,
  type DocumentComment,
} from './CommentsPanel'
import {
  DocumentCanvas,
  type MarginPreset,
  type PageOrientation,
} from './DocumentCanvas'
import { EditorStatusBar } from './EditorStatusBar'
import {
  OfficeToolbar,
  type EditorCommand,
  type EditorTab,
} from './OfficeToolbar'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

const DRAFT_KEY = 'prodac-office-editor-draft-v2'

type ToastKind = 'success' | 'info' | 'warning'

interface ToastState {
  message: string
  kind: ToastKind
}

interface DraftPayload {
  html: string
  comments: DocumentComment[]
  orientation: PageOrientation
  margins: MarginPreset
  zoom: number
  savedAt: string
}

interface PendingComment {
  range: Range
  quote: string
}

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minHeight?: number
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Le contenu du document apparaîtra ici.',
  minHeight = 520,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const savedRangeRef = useRef<Range | null>(null)

  const [activeTab, setActiveTab] = useState<EditorTab>('home')
  const [fontFamily, setFontFamily] = useState('Calibri')
  const [fontSize, setFontSize] = useState('11')
  const [textColor, setTextColor] = useState('#172554')
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>(
    {},
  )
  const [orientation, setOrientation] =
    useState<PageOrientation>('portrait')
  const [margins, setMargins] = useState<MarginPreset>('normal')
  const [zoom, setZoom] = useState(90)
  const [spellCheck, setSpellCheck] = useState(true)
  const [findText, setFindText] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [comments, setComments] = useState<DocumentComment[]>([])
  const [pendingComment, setPendingComment] =
    useState<PendingComment | null>(null)
  const [commentText, setCommentText] = useState('')
  const [toast, setToast] = useState<ToastState>({
    message: tt("Prêt · brouillon enregistré uniquement dans ce navigateur."),
    kind: 'info',
  })
  const [stats, setStats] = useState({
    words: 0,
    characters: 0,
  })

  useEffect(() => {
    updateStats(value)
  }, [value])

  useEffect(() => {
    const styleId = 'office-editor-print-style'
    let printStyle = document.getElementById(
      styleId,
    ) as HTMLStyleElement | null

    if (!printStyle) {
      printStyle = document.createElement('style')
      printStyle.id = styleId
      document.head.appendChild(printStyle)
    }

    printStyle.textContent = `@page { size: A4 ${orientation}; margin: 0; }`
  }, [orientation])

  const pageCount = useMemo(
    () => Math.max(1, Math.ceil(stats.characters / 1800)),
    [stats.characters],
  )

  function showToast(message: string, kind: ToastKind = 'success') {
    setToast({ message, kind })
  }

  function updateStats(html: string) {
    const wrapper = document.createElement('div')
    wrapper.innerHTML = html

    const text = (wrapper.innerText || wrapper.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()

    setStats({
      words: text ? text.split(' ').length : 0,
      characters: text.length,
    })
  }

  function commitHtml(html: string) {
    onChange(html)
    updateStats(html)
  }

  function saveCurrentDocument() {
    const html = editorRef.current?.innerHTML

    if (html === undefined) return

    commitHtml(html)
  }

  function rememberSelection() {
    const selection = window.getSelection()
    const editor = editorRef.current

    if (!selection || selection.rangeCount === 0 || !editor) {
      return
    }

    const range = selection.getRangeAt(0)

    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange()
      updateSelectionState()
    }
  }

  function restoreEditorSelection() {
    const editor = editorRef.current
    const selection = window.getSelection()
    const range = savedRangeRef.current

    if (!editor || !selection) return false

    editor.focus()

    if (range && editor.contains(range.commonAncestorContainer)) {
      selection.removeAllRanges()
      selection.addRange(range)
      return true
    }

    return false
  }

  function updateSelectionState() {
    const editor = editorRef.current
    const selection = window.getSelection()

    if (!editor || !selection || selection.rangeCount === 0) return

    const range = selection.getRangeAt(0)

    if (!editor.contains(range.commonAncestorContainer)) return

    setActiveFormats({
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      justifyLeft: document.queryCommandState('justifyLeft'),
      justifyCenter: document.queryCommandState('justifyCenter'),
      justifyRight: document.queryCommandState('justifyRight'),
      justifyFull: document.queryCommandState('justifyFull'),
      insertUnorderedList: document.queryCommandState('insertUnorderedList'),
      insertOrderedList: document.queryCommandState('insertOrderedList'),
    })
  }

  function runCommand(command: EditorCommand) {
    restoreEditorSelection()
    document.execCommand(command, false)
    saveCurrentDocument()
    rememberSelection()
  }

  function setEditorFontFamily(value: string) {
    setFontFamily(value)
    restoreEditorSelection()
    document.execCommand('fontName', false, value)
    saveCurrentDocument()
  }

  function setEditorFontSize(value: string) {
    const legacySizes: Record<string, string> = {
      '10': '2',
      '11': '3',
      '12': '3',
      '14': '4',
      '16': '5',
      '18': '5',
      '22': '6',
      '26': '7',
    }

    setFontSize(value)
    restoreEditorSelection()
    document.execCommand('fontSize', false, legacySizes[value] ?? '3')
    saveCurrentDocument()
  }

  function setEditorColor(value: string) {
    setTextColor(value)
    restoreEditorSelection()
    document.execCommand('foreColor', false, value)
    saveCurrentDocument()
  }

  function setBlockStyle(value: string) {
    restoreEditorSelection()
    document.execCommand('formatBlock', false, `<${value}>`)
    saveCurrentDocument()
  }

  function setLineSpacing(value: string) {
    restoreEditorSelection()

    const selection = window.getSelection()
    const element = selection?.anchorNode?.parentElement?.closest(
      'p, h1, h2, h3, li, blockquote',
    ) as HTMLElement | null

    if (!element) {
      showToast(
        'Placez le curseur dans un paragraphe pour régler l’interligne.',
        'warning',
      )
      return
    }

    element.style.lineHeight = value
    saveCurrentDocument()
    showToast(`Interligne réglé sur ${value}.`)
  }

  function insertHtml(html: string) {
    restoreEditorSelection()

    if (!window.getSelection()?.rangeCount) {
      editorRef.current?.insertAdjacentHTML('beforeend', html)
    } else {
      document.execCommand('insertHTML', false, html)
    }

    saveCurrentDocument()
  }

  function insertTable(rows: number, columns: number) {
    const headers = Array.from(
      { length: columns },
      (_, index) => `<th>Colonne ${index + 1}</th>`,
    ).join('')

    const bodyRows = Array.from(
      { length: rows },
      () =>
        `<tr>${Array.from(
          { length: columns },
          () => '<td>Valeur</td>',
        ).join('')}</tr>`,
    ).join('')

    insertHtml(
      `<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table><p><br></p>`,
    )

    showToast(`Tableau ${columns} × ${rows} inséré.`)
  }

  function insertImage(file: File) {
    if (!file.type.startsWith('image/')) {
      showToast('Choisissez un fichier image valide.', 'warning')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      const source = String(reader.result)

      insertHtml(
        `<figure class="embedded-image"><img src="${source}" alt="${escapeHtml(
          file.name,
        )}"><figcaption>${escapeHtml(
          file.name,
        )}</figcaption></figure><p><br></p>`,
      )

      showToast('Image incorporée dans le document local.')
    }

    reader.onerror = () => {
      showToast('Impossible de lire cette image.', 'warning')
    }

    reader.readAsDataURL(file)
  }

  function insertPageBreak() {
    insertHtml(
      '<div class="page-break" contenteditable="false"><span>Saut de page</span></div><p><br></p>',
    )

    showToast('Saut de page inséré.')
  }

  function insertDate() {
    const date = new Intl.DateTimeFormat(appLocale(), {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date())

    insertHtml(`<span class="inserted-date">${date}</span>`)
    showToast('Date insérée.')
  }

  function insertDivider() {
    insertHtml('<hr class="document-divider"><p><br></p>')
    showToast('Séparateur inséré.')
  }

  function insertVariable() {
    insertHtml(
      '<span class="document-variable" contenteditable="false">{{VARIABLE}}</span>',
    )

    showToast('Variable insérée.')
  }

  async function importDocx(file: File) {
    if (!file.name.toLowerCase().endsWith('.docx')) {
      showToast('Sélectionnez un fichier au format .docx.', 'warning')
      return
    }

    try {
      const result = await mammoth.convertToHtml({
        arrayBuffer: await file.arrayBuffer(),
      })

      const cleanHtml = sanitizeImportedHtml(result.value)

      if (!cleanHtml.trim()) {
        showToast('Aucun contenu exploitable n’a été trouvé.', 'warning')
        return
      }

      commitHtml(cleanHtml)
      setComments([])

      showToast(
        'Import DOCX terminé : titres, listes et tableaux sont conservés lorsque possible.',
        'info',
      )
    } catch {
      showToast(
        'L’import DOCX a échoué. Vérifiez le fichier puis réessayez.',
        'warning',
      )
    }
  }

  function newDocument() {
    if (!window.confirm(tt("Remplacer le document actuel par une page vierge ?"))) {
      return
    }

    const blank = '<p><br></p>'

    commitHtml(blank)
    setComments([])
    showToast('Nouveau document créé.')
  }

  function saveDraft() {
    const draft: DraftPayload = {
      html: editorRef.current?.innerHTML ?? value,
      comments,
      orientation,
      margins,
      zoom,
      savedAt: new Date().toLocaleString(appLocale()),
    }

    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    showToast(`Brouillon enregistré localement le ${draft.savedAt}.`)
  }

  function loadDraft() {
    const rawDraft = localStorage.getItem(DRAFT_KEY)

    if (!rawDraft) {
      showToast('Aucun brouillon local n’est disponible.', 'warning')
      return
    }

    try {
      const draft = JSON.parse(rawDraft) as DraftPayload

      commitHtml(draft.html)
      setComments(draft.comments ?? [])
      setOrientation(draft.orientation ?? 'portrait')
      setMargins(draft.margins ?? 'normal')
      setZoom(draft.zoom ?? 90)

      showToast(
        `Brouillon local chargé (${draft.savedAt ?? 'date inconnue'}).`,
        'info',
      )
    } catch {
      showToast('Ce brouillon local est illisible.', 'warning')
    }
  }

  function exportHtml() {
    const source = editorRef.current?.innerHTML ?? value

    const blob = new Blob(
      [createDownloadDocument(source, orientation, margins)],
      { type: 'text/html;charset=utf-8' },
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'document.html'

    document.body.appendChild(link)
    link.click()
    link.remove()

    URL.revokeObjectURL(url)

    showToast('Document HTML téléchargé.')
  }

  function printDocument() {
    saveCurrentDocument()
    window.print()

    showToast(
      'Boîte d’impression ouverte. Choisissez « Enregistrer au format PDF » si nécessaire.',
      'info',
    )
  }

  function findNext() {
    const query = findText.trim()

    if (!query) {
      showToast('Saisissez un terme à rechercher.', 'warning')
      return false
    }

    const editor = editorRef.current

    if (!editor) return false

    const nodes = collectTextNodes(editor)
    const selection = window.getSelection()

    const currentNode =
      selection?.rangeCount && selection.getRangeAt(0).endContainer
        ? selection.getRangeAt(0).endContainer
        : null

    const currentIndex = currentNode
      ? nodes.findIndex(
          (node) => node === currentNode || node.parentNode === currentNode,
        )
      : -1

    const orderedNodes = [
      ...nodes.slice(currentIndex + 1),
      ...nodes.slice(0, currentIndex + 1),
    ]

    for (const node of orderedNodes) {
      const index = node.data
        .toLocaleLowerCase('fr')
        .indexOf(query.toLocaleLowerCase('fr'))

      if (index >= 0) {
        const range = document.createRange()

        range.setStart(node, index)
        range.setEnd(node, index + query.length)

        selection?.removeAllRanges()
        selection?.addRange(range)

        savedRangeRef.current = range.cloneRange()

        node.parentElement?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        })

        showToast('Occurrence sélectionnée.', 'info')
        return true
      }
    }

    showToast('Aucune occurrence trouvée.', 'warning')
    return false
  }

  function replaceOne() {
    const selection = window.getSelection()
    const currentText = selection?.toString() ?? ''

    if (
      currentText.toLocaleLowerCase('fr') !==
      findText.trim().toLocaleLowerCase('fr')
    ) {
      if (!findNext()) return
    }

    const range = window.getSelection()?.getRangeAt(0)

    if (!range) return

    range.deleteContents()

    const replacement = document.createTextNode(replaceText)

    range.insertNode(replacement)
    range.setStartAfter(replacement)
    range.collapse(true)

    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)

    savedRangeRef.current = range.cloneRange()

    saveCurrentDocument()
    showToast('Occurrence remplacée.')
  }

  function replaceAll() {
    const query = findText.trim()
    const editor = editorRef.current

    if (!query) {
      showToast('Saisissez un terme à rechercher.', 'warning')
      return
    }

    if (!editor) return

    const expression = new RegExp(escapeRegExp(query), 'gi')
    let replacementCount = 0

    collectTextNodes(editor).forEach((node) => {
      expression.lastIndex = 0

      if (!expression.test(node.data)) return

      expression.lastIndex = 0

      const fragment = document.createDocumentFragment()
      let cursor = 0

      node.data.replace(expression, (match, offset: number) => {
        fragment.append(document.createTextNode(node.data.slice(cursor, offset)))
        fragment.append(document.createTextNode(replaceText))

        cursor = offset + match.length
        replacementCount += 1

        return match
      })

      fragment.append(document.createTextNode(node.data.slice(cursor)))
      node.parentNode?.replaceChild(fragment, node)
    })

    if (!replacementCount) {
      showToast('Aucune occurrence à remplacer.', 'warning')
      return
    }

    saveCurrentDocument()

    showToast(
      `${replacementCount} occurrence${
        replacementCount > 1 ? 's' : ''
      } remplacée${replacementCount > 1 ? 's' : ''}.`,
    )
  }

  function startComment() {
    const selection = window.getSelection()
    const editor = editorRef.current

    if (!selection || selection.rangeCount === 0 || !editor) {
      showToast('Sélectionnez d’abord le texte à commenter.', 'warning')
      return
    }

    const range = selection.getRangeAt(0)
    const quote = selection.toString().trim()

    if (!quote || !editor.contains(range.commonAncestorContainer)) {
      showToast('Sélectionnez du texte dans le document.', 'warning')
      return
    }

    setPendingComment({
      range: range.cloneRange(),
      quote,
    })

    setCommentText('')
  }

  function submitComment() {
    if (!pendingComment || !commentText.trim()) return

    const editor = editorRef.current

    if (
      !editor ||
      !editor.contains(pendingComment.range.commonAncestorContainer)
    ) {
      showToast('La sélection n’est plus disponible. Réessayez.', 'warning')
      setPendingComment(null)
      return
    }

    const id = `comment-${Date.now()}`
    const marker = document.createElement('mark')

    marker.className = 'document-comment'
    marker.dataset.commentId = id

    try {
      const content = pendingComment.range.extractContents()

      marker.append(content)
      pendingComment.range.insertNode(marker)
    } catch {
      showToast(
        'Impossible d’ajouter ce commentaire à cette sélection.',
        'warning',
      )
      return
    }

    setComments((current) => [
      {
        id,
        quote: pendingComment.quote,
        text: commentText.trim(),
        createdAt: new Date().toLocaleString(appLocale()),
      },
      ...current,
    ])

    setPendingComment(null)
    saveCurrentDocument()
    showToast('Commentaire ajouté.')
  }

  function focusComment(id: string) {
    const marker = editorRef.current?.querySelector<HTMLElement>(
      `[data-comment-id="${id}"]`,
    )

    if (!marker) {
      showToast('L’ancre de ce commentaire n’est plus présente.', 'warning')
      return
    }

    marker.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    })

    const range = document.createRange()

    range.selectNodeContents(marker)

    const selection = window.getSelection()

    selection?.removeAllRanges()
    selection?.addRange(range)

    savedRangeRef.current = range.cloneRange()
  }

  function removeComment(id: string, resolved: boolean) {
    editorRef.current
      ?.querySelectorAll<HTMLElement>(`[data-comment-id="${id}"]`)
      .forEach((marker) => {
        marker.replaceWith(...Array.from(marker.childNodes))
      })

    setComments((current) => current.filter((comment) => comment.id !== id))

    saveCurrentDocument()

    showToast(resolved ? 'Commentaire résolu.' : 'Commentaire supprimé.')
  }

  const toastColor = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    info: 'border-blue-200 bg-blue-50 text-blue-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
  }[toast.kind]

  return (
    <div
      className="flex w-full flex-col overflow-hidden bg-[#d6dde2] font-sans"
      style={{ minHeight }}
      data-placeholder={placeholder}
    >
      <OfficeToolbar
        activeTab={activeTab}
        activeFormats={activeFormats}
        fontFamily={fontFamily}
        fontSize={fontSize}
        textColor={textColor}
        orientation={orientation}
        margins={margins}
        zoom={zoom}
        spellCheck={spellCheck}
        findText={findText}
        replaceText={replaceText}
        onTabChange={setActiveTab}
        onCommand={runCommand}
        onFontFamily={setEditorFontFamily}
        onFontSize={setEditorFontSize}
        onTextColor={setEditorColor}
        onBlockStyle={setBlockStyle}
        onLineSpacing={setLineSpacing}
        onInsertTable={insertTable}
        onInsertImage={insertImage}
        onInsertPageBreak={insertPageBreak}
        onInsertDate={insertDate}
        onInsertDivider={insertDivider}
        onInsertVariable={insertVariable}
        onOrientationChange={setOrientation}
        onMarginsChange={setMargins}
        onZoomChange={setZoom}
        onNewDocument={newDocument}
        onImport={importDocx}
        onSaveDraft={saveDraft}
        onLoadDraft={loadDraft}
        onExportHtml={exportHtml}
        onPrint={printDocument}
        onFindTextChange={setFindText}
        onReplaceTextChange={setReplaceText}
        onFindNext={findNext}
        onReplaceOne={replaceOne}
        onReplaceAll={replaceAll}
        onSpellCheckToggle={() => setSpellCheck((current) => !current)}
        onAddComment={startComment}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <DocumentCanvas
          ref={editorRef}
          html={value}
          orientation={orientation}
          margins={margins}
          zoom={zoom}
          spellCheck={spellCheck}
          onInput={saveCurrentDocument}
          onSelectionChange={rememberSelection}
          onFocus={rememberSelection}
        />

        {toast.message && (
          <div
            role="status"
            className={`absolute bottom-4 start-4 z-30 flex max-w-[min(34rem,calc(100%-2rem))] items-center gap-2 rounded-md border px-3 py-2 text-xs shadow-lg ${toastColor}`}
          >
            {toast.kind === 'warning' ? (
              <FileWarningIcon size={15} />
            ) : (
              <InfoIcon size={15} />
            )}

            <span>{toast.message}</span>

            <button
              type="button"
              aria-label={tt("Fermer la notification")}
              onClick={() =>
                setToast({
                  message: '',
                  kind: 'info',
                })
              }
              className="ms-1 rounded p-0.5 hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              <XIcon size={14} />
            </button>
          </div>
        )}
      </div>

      <div id="editor-stats">
        <EditorStatusBar
          words={stats.words}
          characters={stats.characters}
          pageCount={pageCount}
          zoom={zoom}
          spellCheck={spellCheck}
          statusMessage="Brouillon "
        />
      </div>

      {pendingComment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 p-4">
          <form
            aria-modal="true"
            role="dialog"
            aria-labelledby="comment-title"
            onSubmit={(event) => {
              event.preventDefault()
              submitComment()
            }}
            className="w-full max-w-md rounded-lg border border-slate-300 bg-white p-5 shadow-2xl"
          >
            <h2
              id="comment-title"
              className="text-base font-semibold text-slate-900"
            >{tt("Ajouter un commentaire")}</h2>

            <p className="mt-2 rounded bg-slate-50 p-2 text-xs italic text-slate-600">
              “{pendingComment.quote}”
            </p>

            <label
              htmlFor="comment-text"
              className="mt-4 block text-sm font-medium text-slate-700"
            >{tt("Commentaire")}</label>

            <textarea
              id="comment-text"
              autoFocus
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              className="mt-1 h-24 w-full resize-y rounded border border-slate-300 p-2 text-sm outline-none focus:ring-2 focus:ring-[#2b6ea6]"
              placeholder={tt("Saisissez votre commentaire…")}
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingComment(null)}
                className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b6ea6]"
              >{tt("Annuler")}</button>

              <button
                type="submit"
                disabled={!commentText.trim()}
                className="rounded bg-[#24618f] px-3 py-2 text-sm font-medium text-white hover:bg-[#174d76] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b6ea6] disabled:cursor-not-allowed disabled:opacity-50"
              >{tt("Ajouter")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

function collectTextNodes(root: HTMLElement): Text[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement

      if (!parent || parent.closest('script, style, [contenteditable="false"]')) {
        return NodeFilter.FILTER_REJECT
      }

      return node.data.trim()
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT
    },
  })

  const nodes: Text[] = []
  let node = walker.nextNode()

  while (node) {
    nodes.push(node as Text)
    node = walker.nextNode()
  }

  return nodes
}

function sanitizeImportedHtml(html: string): string {
  const parsed = new DOMParser().parseFromString(html, 'text/html')

  parsed
    .querySelectorAll('script, iframe, object, embed, form, button, input')
    .forEach((node) => node.remove())

  parsed.querySelectorAll('*').forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase()

      if (
        name.startsWith('on') ||
        (name === 'href' && !attribute.value.startsWith('#'))
      ) {
        element.removeAttribute(attribute.name)
      }
    })
  })

  return parsed.body.innerHTML
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function createDownloadDocument(
  body: string,
  orientation: PageOrientation,
  margins: MarginPreset,
): string {
  const margin =
    margins === 'narrow' ? '10mm' : margins === 'wide' ? '25mm' : '17mm'

  const pageWidth = orientation === 'landscape' ? '270mm' : '176mm'

  const css = [
    `@page { size: A4 ${orientation}; margin: 0; }`,
    'body { margin: 0; background: #fff; color: #172554; font-family: Calibri, Arial, sans-serif; }',
    `.office-document { max-width: ${pageWidth}; margin: 14mm auto; padding: 0 ${margin}; font-size: 11pt; line-height: 1.24; }`,
    'table { width: 100%; border-collapse: collapse; }',
    'th, td { border: 1px solid #27394a; padding: 2px 5px; }',
    'th { background: #31495d; color: #fff; text-align: left; }',
    'td:not(:first-child) { text-align: right; }',
    '.doc-heading { text-align: center; }',
    '.org-name, h1, h2, h3 { color: #245c8a; }',
    '.report-status { color: #13845c; }',
    '.page-break { break-before: page; page-break-before: always; }',
  ].join('\n')

  return [
    '<!doctype html>',
    '<html lang="fr">',
    '<head>',
    '<meta charset="utf-8">',
    '<title>Document</title>',
    `<style>${css}</style>`,
    '</head>',
    '<body>',
    `<main class="office-document">${body}</main>`,
    '</body>',
    '</html>',
  ].join('\n')
}