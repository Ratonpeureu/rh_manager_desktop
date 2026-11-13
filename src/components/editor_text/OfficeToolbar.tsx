import React, { useRef, useState } from 'react'

import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  CalendarDaysIcon,
  CircleEllipsisIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  EraserIcon,
  FileDownIcon,
  FilePlus2Icon,
  FileUpIcon,
  FolderOpenIcon,
  ImagePlusIcon,
  ItalicIcon,
  LayoutTemplateIcon,
  ListIcon,
  ListOrderedIcon,
  Maximize2Icon,
  MessageSquarePlusIcon,
  Minimize2Icon,
  MinusIcon,
  MoreHorizontalIcon,
  PaletteIcon,
  PrinterIcon,
  Redo2Icon,
  ReplaceIcon,
  RotateCwIcon,
  SearchIcon,
  SpellCheck2Icon,
  Table2Icon,
  UnderlineIcon,
  Undo2Icon,
  VariableIcon,
} from 'lucide-react'

import type { MarginPreset, PageOrientation } from './DocumentCanvas'
import { tt } from '@/i18n/translate';

export type EditorTab = 'home' | 'insert' | 'layout' | 'review'

export type EditorCommand =
  | 'undo'
  | 'redo'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'removeFormat'
  | 'justifyLeft'
  | 'justifyCenter'
  | 'justifyRight'
  | 'justifyFull'
  | 'insertUnorderedList'
  | 'insertOrderedList'

interface OfficeToolbarProps {
  activeTab: EditorTab
  activeFormats: Record<string, boolean>
  fontFamily: string
  fontSize: string
  textColor: string
  orientation: PageOrientation
  margins: MarginPreset
  zoom: number
  spellCheck: boolean
  findText: string
  replaceText: string
  onTabChange: (tab: EditorTab) => void
  onCommand: (command: EditorCommand) => void
  onFontFamily: (value: string) => void
  onFontSize: (value: string) => void
  onTextColor: (value: string) => void
  onBlockStyle: (value: string) => void
  onLineSpacing: (value: string) => void
  onInsertTable: (rows: number, columns: number) => void
  onInsertImage: (file: File) => void
  onInsertPageBreak: () => void
  onInsertDate: () => void
  onInsertDivider: () => void
  onInsertVariable: () => void
  onOrientationChange: (value: PageOrientation) => void
  onMarginsChange: (value: MarginPreset) => void
  onZoomChange: (value: number) => void
  onNewDocument: () => void
  onImport: (file: File) => void
  onSaveDraft: () => void
  onLoadDraft: () => void
  onExportHtml: () => void
  onPrint: () => void
  onFindTextChange: (value: string) => void
  onReplaceTextChange: (value: string) => void
  onFindNext: () => void
  onReplaceOne: () => void
  onReplaceAll: () => void
  onSpellCheckToggle: () => void
  onAddComment: () => void
}

interface ToolButtonProps {
  label: string
  onAction: () => void
  children: React.ReactNode
  active?: boolean
  disabled?: boolean
  className?: string
}

function ToolButton({
  label,
  onAction,
  children,
  active = false,
  disabled = false,
  className = '',
}: ToolButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      disabled={disabled}
      onMouseDown={(event) => {
        event.preventDefault()
        onAction()
      }}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-1.5 text-ink-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'border-accent-300 bg-accent-100 text-accent-800 shadow-flat'
          : 'border-transparent hover:border-ink-200 hover:bg-paper hover:text-ink-900'
      } ${className}`}
    >
      {children}
    </button>
  )
}

function ToolGroup({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section className="flex min-h-14 items-center gap-1 border-e border-ink-200/70 pe-2 last:border-e-0">
      <span className="sr-only">{label}</span>
      {children}
    </section>
  )
}

function InsertTableButton({
  onInsertTable,
}: {
  onInsertTable: (rows: number, columns: number) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [selected, setSelected] = useState({
    rows: 3,
    columns: 3,
  })

  return (
    <div className="relative">
      <ToolButton
        label={tt("Insérer un tableau")}
        onAction={() => setIsOpen((open) => !open)}
      >
        <Table2Icon size={18} />
      </ToolButton>

      {isOpen && (
        <div
          role="dialog"
          aria-label={tt("Choisir la taille du tableau")}
          className="absolute start-0 top-10 z-40 w-56 rounded-2xl border border-ink-200 bg-paper p-3 shadow-raise-lg"
        >
          <p className="mb-2 text-xs font-bold text-ink-800">{tt("Tableau {{columns}} × {{rows}}", { columns: selected.columns, rows: selected.rows })}</p>

          <div className="grid grid-cols-6 gap-1" aria-label={tt("Grille de sélection")}>
            {Array.from({ length: 36 }, (_, index) => {
              const row = Math.floor(index / 6) + 1
              const column = (index % 6) + 1
              const active = row <= selected.rows && column <= selected.columns

              return (
                <button
                  key={`${row}-${column}`}
                  type="button"
                  aria-label={tt("{{column}} colonnes, {{row}} lignes", { column, row })}
                  onMouseEnter={() =>
                    setSelected({
                      rows: row,
                      columns: column,
                    })
                  }
                  onFocus={() =>
                    setSelected({
                      rows: row,
                      columns: column,
                    })
                  }
                  onClick={() => {
                    onInsertTable(row, column)
                    setIsOpen(false)
                  }}
                  className={`h-5 rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 ${
                    active
                      ? 'border-accent-500 bg-accent-200'
                      : 'border-ink-200 bg-paper hover:border-ink-300 hover:bg-ink-50'
                  }`}
                />
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              onInsertTable(selected.rows, selected.columns)
              setIsOpen(false)
            }}
            className="mt-3 w-full rounded-lg bg-ink-900 px-2 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
          >{tt("Insérer le tableau")}</button>
        </div>
      )}
    </div>
  )
}

export function OfficeToolbar(props: OfficeToolbarProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const docxInputRef = useRef<HTMLInputElement>(null)

  const {
    activeTab,
    activeFormats,
    fontFamily,
    fontSize,
    textColor,
    orientation,
    margins,
    zoom,
    spellCheck,
    findText,
    replaceText,
    onTabChange,
    onCommand,
    onFontFamily,
    onFontSize,
    onTextColor,
    onBlockStyle,
    onLineSpacing,
    onInsertTable,
    onInsertImage,
    onInsertPageBreak,
    onInsertDate,
    onInsertDivider,
    onInsertVariable,
    onOrientationChange,
    onMarginsChange,
    onZoomChange,
    onNewDocument,
    onImport,
    onSaveDraft,
    onLoadDraft,
    onExportHtml,
    onPrint,
    onFindTextChange,
    onReplaceTextChange,
    onFindNext,
    onReplaceOne,
    onReplaceAll,
    onSpellCheckToggle,
    onAddComment,
  } = props

  const tabs: { id: EditorTab; label: string }[] = [
    { id: 'home', label: tt("Accueil") },
    { id: 'insert', label: tt("Insertion") },
    { id: 'layout', label: tt("Mise en page") },
    { id: 'review', label: tt("Révision") },
  ]

  const selectClassName =
    'h-7 rounded-lg border border-ink-200 bg-paper px-2 text-xs text-ink-800 outline-none transition focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

  const inputClassName =
    'h-7 rounded-lg border border-ink-200 bg-paper px-2 text-xs text-ink-800 outline-none transition placeholder:text-ink-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-100'

  return (
    <header className="office-toolbar shrink-0 overflow-hidden border-b border-ink-200/70 bg-paper">
      <div className="flex h-11 items-center justify-between gap-3 border-b border-ink-200/70 bg-paper px-4">
        <nav
          aria-label={tt("Onglets du ruban")}
          className="flex h-full items-stretch gap-1 overflow-x-auto"
        >
          <button
            type="button"
            onClick={onNewDocument}
            className="shrink-0 border-b-2 border-transparent px-2 text-[13px] font-semibold text-ink-700 transition-colors hover:bg-ink-50 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-500"
          >{tt("Fichier")}</button>

          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`shrink-0 border-b-2 px-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-500 ${
                activeTab === tab.id
                  ? 'border-accent-500 font-bold text-ink-900'
                  : 'border-transparent text-ink-500 hover:bg-ink-50 hover:text-ink-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-1 sm:flex">
          <ToolButton
            label={tt("Enregistrer le brouillon local")}
            onAction={onSaveDraft}
          >
            <FileDownIcon size={17} />
          </ToolButton>

          <ToolButton
            label={tt("Charger le brouillon local")}
            onAction={onLoadDraft}
          >
            <FolderOpenIcon size={17} />
          </ToolButton>

          <ToolButton label={tt("Exporter en HTML")} onAction={onExportHtml}>
            <DownloadIcon size={17} />
          </ToolButton>

          <ToolButton
            label={tt("Imprimer ou enregistrer en PDF")}
            onAction={onPrint}
          >
            <PrinterIcon size={17} />
          </ToolButton>
        </div>
      </div>

      <div className="overflow-x-auto border-b border-ink-200/70 bg-ink-50/70 px-4 py-2">
        {activeTab === 'home' && (
          <div className="flex min-h-[58px] min-w-max items-center gap-2">
            <ToolGroup label={tt("Document")}>
              <ToolButton label={tt("Nouveau document")} onAction={onNewDocument}>
                <FilePlus2Icon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Importer un fichier DOCX")}
                onAction={() => docxInputRef.current?.click()}
              >
                <FileUpIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Enregistrer le brouillon local")}
                onAction={onSaveDraft}
              >
                <FileDownIcon size={18} />
              </ToolButton>
            </ToolGroup>

            <ToolGroup label={tt("Historique")}>
              <ToolButton label={tt("Annuler")} onAction={() => onCommand('undo')}>
                <Undo2Icon size={18} />
              </ToolButton>

              <ToolButton label={tt("Rétablir")} onAction={() => onCommand('redo')}>
                <Redo2Icon size={18} />
              </ToolButton>
            </ToolGroup>

            <ToolGroup label={tt("Style")}>
              <div className="flex flex-col gap-0.5">
                <label htmlFor="block-style" className="sr-only">{tt("Style du paragraphe")}</label>

                <select
                  id="block-style"
                  onChange={(event) => onBlockStyle(event.target.value)}
                  className={`w-28 ${selectClassName}`}
                >
                  <option value="p">{tt("Normal")}</option>
                  <option value="h1">{tt("Titre 1")}</option>
                  <option value="h2">{tt("Titre 2")}</option>
                  <option value="blockquote">{tt("Citation")}</option>
                </select>

                <span className="text-center text-[9px] font-medium text-ink-500">{tt("Style")}</span>
              </div>

              <div className="flex flex-col gap-0.5">
                <label htmlFor="font-family" className="sr-only">{tt("Police")}</label>

                <select
                  id="font-family"
                  value={fontFamily}
                  onChange={(event) => onFontFamily(event.target.value)}
                  className={`w-28 ${selectClassName}`}
                >
                  {['Calibri', 'Arial', 'Georgia', 'Times New Roman'].map(
                    (font) => (
                      <option key={font}>{font}</option>
                    ),
                  )}
                </select>

                <span className="text-center text-[9px] font-medium text-ink-500">{tt("Police")}</span>
              </div>

              <div className="flex flex-col gap-0.5">
                <label htmlFor="font-size" className="sr-only">{tt("Taille")}</label>

                <select
                  id="font-size"
                  value={fontSize}
                  onChange={(event) => onFontSize(event.target.value)}
                  className={`w-14 ${selectClassName}`}
                >
                  {['10', '11', '12', '14', '16', '18', '22', '26'].map(
                    (size) => (
                      <option key={size}>{size}</option>
                    ),
                  )}
                </select>

                <span className="text-center text-[9px] font-medium text-ink-500">{tt("Taille")}</span>
              </div>

              <ToolButton
                label={tt("Gras")}
                active={activeFormats.bold}
                onAction={() => onCommand('bold')}
              >
                <BoldIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Italique")}
                active={activeFormats.italic}
                onAction={() => onCommand('italic')}
              >
                <ItalicIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Souligné")}
                active={activeFormats.underline}
                onAction={() => onCommand('underline')}
              >
                <UnderlineIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Effacer la mise en forme")}
                onAction={() => onCommand('removeFormat')}
              >
                <EraserIcon size={18} />
              </ToolButton>

              <label className="relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-600 transition-colors hover:bg-paper focus-within:ring-2 focus-within:ring-accent-500">
                <PaletteIcon size={17} />

                <input
                  type="color"
                  value={textColor}
                  onChange={(event) => onTextColor(event.target.value)}
                  className="absolute bottom-0 h-1.5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  aria-label={tt("Couleur du texte")}
                />
              </label>
            </ToolGroup>

            <ToolGroup label={tt("Paragraphe")}>
              <ToolButton
                label={tt("Aligner à gauche")}
                active={activeFormats.justifyLeft}
                onAction={() => onCommand('justifyLeft')}
              >
                <AlignLeftIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Centrer")}
                active={activeFormats.justifyCenter}
                onAction={() => onCommand('justifyCenter')}
              >
                <AlignCenterIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Aligner à droite")}
                active={activeFormats.justifyRight}
                onAction={() => onCommand('justifyRight')}
              >
                <AlignRightIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Justifier")}
                active={activeFormats.justifyFull}
                onAction={() => onCommand('justifyFull')}
              >
                <AlignJustifyIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Liste à puces")}
                active={activeFormats.insertUnorderedList}
                onAction={() => onCommand('insertUnorderedList')}
              >
                <ListIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Liste numérotée")}
                active={activeFormats.insertOrderedList}
                onAction={() => onCommand('insertOrderedList')}
              >
                <ListOrderedIcon size={18} />
              </ToolButton>

              <div className="flex flex-col gap-0.5">
                <label htmlFor="line-spacing" className="sr-only">{tt("Interligne")}</label>

                <select
                  id="line-spacing"
                  onChange={(event) => onLineSpacing(event.target.value)}
                  className={`w-20 ${selectClassName}`}
                >
                  <option value="1.15">1,15</option>
                  <option value="1">{tt("Simple")}</option>
                  <option value="1.5">1,5</option>
                  <option value="2">{tt("Double")}</option>
                </select>

                <span className="text-center text-[9px] font-medium text-ink-500">{tt("Interligne")}</span>
              </div>
            </ToolGroup>
          </div>
        )}

        {activeTab === 'insert' && (
          <div className="flex min-h-[58px] min-w-max items-center gap-2">
            <ToolGroup label={tt("Tableaux et médias")}>
              <InsertTableButton onInsertTable={onInsertTable} />

              <ToolButton
                label={tt("Insérer une image locale")}
                onAction={() => imageInputRef.current?.click()}
              >
                <ImagePlusIcon size={18} />
              </ToolButton>
            </ToolGroup>

            <ToolGroup label={tt("Éléments")}>
              <ToolButton
                label={tt("Insérer un saut de page")}
                onAction={onInsertPageBreak}
              >
                <MoreHorizontalIcon size={19} />
              </ToolButton>

              <ToolButton
                label={tt("Insérer la date du jour")}
                onAction={onInsertDate}
              >
                <CalendarDaysIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Insérer un séparateur")}
                onAction={onInsertDivider}
              >
                <MinusIcon size={20} />
              </ToolButton>

              <ToolButton
                label={tt("Insérer une variable")}
                onAction={onInsertVariable}
              >
                <VariableIcon size={18} />
              </ToolButton>
            </ToolGroup>

            <p className="max-w-60 text-xs leading-4 text-ink-500">{tt("Les images sont incorporées dans le brouillon local et l’export HTML.")}</p>
          </div>
        )}

        {activeTab === 'layout' && (
          <div className="flex min-h-[58px] min-w-max items-center gap-2">
            <ToolGroup label={tt("Orientation")}>
              <ToolButton
                label={tt("Format portrait")}
                active={orientation === 'portrait'}
                onAction={() => onOrientationChange('portrait')}
              >
                <LayoutTemplateIcon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Format paysage")}
                active={orientation === 'landscape'}
                onAction={() => onOrientationChange('landscape')}
              >
                <RotateCwIcon size={18} />
              </ToolButton>
            </ToolGroup>

            <ToolGroup label={tt("Marges")}>
              {(
                [
                  ['normal', 'Normales'],
                  ['narrow', 'Étroites'],
                  ['wide', 'Larges'],
                ] as [MarginPreset, string][]
              ).map(([value, label]) => (
                <ToolButton
                  key={value}
                  label={tt("Marges {{toLowerCase}}", { toLowerCase: label.toLowerCase() })}
                  active={margins === value}
                  onAction={() => onMarginsChange(value)}
                  className="min-w-[72px] text-xs"
                >
                  {label}
                </ToolButton>
              ))}
            </ToolGroup>

            <ToolGroup label={tt("Affichage")}>
              <ToolButton
                label={tt("Réduire le zoom")}
                onAction={() => onZoomChange(Math.max(60, zoom - 10))}
              >
                <Minimize2Icon size={18} />
              </ToolButton>

              <span className="w-11 rounded-md bg-paper py-1 text-center font-mono text-xs font-semibold text-ink-700">
                {zoom}%
              </span>

              <ToolButton
                label={tt("Augmenter le zoom")}
                onAction={() => onZoomChange(Math.min(130, zoom + 10))}
              >
                <Maximize2Icon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Ajuster à 100%")}
                onAction={() => onZoomChange(100)}
              >
                <CircleEllipsisIcon size={18} />
              </ToolButton>
            </ToolGroup>

            <p className="max-w-72 text-xs leading-4 text-ink-500">{tt("Ces réglages modifient le canevas et sont appliqués à l’impression navigateur.")}</p>
          </div>
        )}

        {activeTab === 'review' && (
          <div className="flex min-h-[58px] min-w-max items-center gap-2">
            <ToolGroup label={tt("Rechercher et remplacer")}>
              <div className="flex flex-col gap-1">
                <label htmlFor="find-text" className="sr-only">{tt("Rechercher")}</label>

                <input
                  id="find-text"
                  value={findText}
                  onChange={(event) => onFindTextChange(event.target.value)}
                  placeholder={tt("Rechercher")}
                  className={`w-40 ${inputClassName}`}
                />

                <label htmlFor="replace-text" className="sr-only">{tt("Remplacer par")}</label>

                <input
                  id="replace-text"
                  value={replaceText}
                  onChange={(event) =>
                    onReplaceTextChange(event.target.value)
                  }
                  placeholder={tt("Remplacer par")}
                  className={`w-40 ${inputClassName}`}
                />
              </div>

              <div className="flex flex-col gap-1">
                <ToolButton label={tt("Occurrence suivante")} onAction={onFindNext}>
                  <SearchIcon size={17} />
                </ToolButton>

                <ToolButton
                  label={tt("Remplacer cette occurrence")}
                  onAction={onReplaceOne}
                >
                  <ReplaceIcon size={17} />
                </ToolButton>
              </div>

              <ToolButton
                label={tt("Tout remplacer")}
                onAction={onReplaceAll}
                className="h-16 min-w-[72px] text-xs font-semibold"
              >
                <span className="leading-4">{tt("Tout")}<br />
                  remplacer
                </span>
              </ToolButton>
            </ToolGroup>

            <ToolGroup label={tt("Révision")}>
              <ToolButton
                label={
                  spellCheck
                    ? tt("Désactiver la correction orthographique")
                    : tt("Activer la correction orthographique")
                }
                active={spellCheck}
                onAction={onSpellCheckToggle}
              >
                <SpellCheck2Icon size={18} />
              </ToolButton>

              <ToolButton
                label={tt("Ajouter un commentaire au texte sélectionné")}
                onAction={onAddComment}
                className="min-w-[100px] gap-1.5 text-xs font-semibold"
              >
                <MessageSquarePlusIcon size={17} />{tt("Commentaire")}</ToolButton>

              <ToolButton
                label={tt("Statistiques du document")}
                onAction={() =>
                  document.getElementById('editor-stats')?.scrollIntoView({
                    behavior: 'smooth',
                  })
                }
                className="min-w-[86px] gap-1.5 text-xs font-semibold"
              >
                <ClipboardCheckIcon size={17} />{tt("Statistiques")}</ToolButton>
            </ToolGroup>
          </div>
        )}
      </div>

      <input
        ref={docxInputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]

          if (file) {
            onImport(file)
          }

          event.currentTarget.value = ''
        }}
      />

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]

          if (file) {
            onInsertImage(file)
          }

          event.currentTarget.value = ''
        }}
      />
    </header>
  )
}