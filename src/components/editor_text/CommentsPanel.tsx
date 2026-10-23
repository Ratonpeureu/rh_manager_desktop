import React from 'react'
import {
  CheckIcon,
  MessageSquareTextIcon,
  Trash2Icon,
} from 'lucide-react'

export interface DocumentComment {
  id: string
  quote: string
  text: string
  createdAt: string
}

interface CommentsPanelProps {
  comments: DocumentComment[]
  onFocusComment: (id: string) => void
  onResolveComment: (id: string) => void
  onDeleteComment: (id: string) => void
}

export function CommentsPanel({
  comments,
  onFocusComment,
  onResolveComment,
  onDeleteComment,
}: CommentsPanelProps) {
  return (
    <aside
      aria-label="Commentaires du document"
      className="editor-comments-panel w-full shrink-0 border-l border-ink-200/70 bg-paper lg:w-80"
    >
      <div className="flex items-center justify-between border-b border-ink-200/70 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-100 text-accent-700">
            <MessageSquareTextIcon size={16} strokeWidth={2.3} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-ink-900">
              Commentaires
            </h2>
            <p className="text-[10px] text-ink-500">
              Révision du document
            </p>
          </div>
        </div>

        <span className="rounded-full border border-ink-200 bg-ink-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink-600">
          {comments.length}
        </span>
      </div>

      <div className="max-h-[34vh] space-y-3 overflow-y-auto p-3 lg:max-h-none">
        {comments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-300 bg-ink-50/70 px-4 py-6 text-center">
            <MessageSquareTextIcon
              size={20}
              className="mx-auto mb-2 text-ink-400"
            />
            <p className="text-xs font-semibold text-ink-700">
              Aucun commentaire
            </p>
            <p className="mt-1 text-xs leading-5 text-ink-500">
              Sélectionnez du texte puis utilisez « Ajouter un commentaire »
              dans l’onglet Révision.
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <article
              key={comment.id}
              className="rounded-2xl border border-ink-200/70 bg-paper p-3 shadow-flat"
            >
              <button
                type="button"
                onClick={() => onFocusComment(comment.id)}
                className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
              >
                <p className="line-clamp-2 border-l-2 border-accent-500 pl-2 text-xs italic leading-5 text-ink-500">
                  “{comment.quote}”
                </p>

                <p className="mt-2 text-sm leading-5 text-ink-900">
                  {comment.text}
                </p>

                <p className="mt-2 text-[10px] text-ink-400">
                  {comment.createdAt}
                </p>
              </button>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onResolveComment(comment.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <CheckIcon size={13} strokeWidth={2.5} />
                  Résoudre
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteComment(comment.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-400"
                >
                  <Trash2Icon size={13} />
                  Supprimer
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </aside>
  )
}