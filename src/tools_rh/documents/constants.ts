import {
  FileText,
  Receipt,
  UserSquare2,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

export type DocType =
  | 'facture'
  | 'cv'
  | 'paye'
  | 'document'
  | 'formulaire'
  | 'rapport'

export type DocumentStatus =
  | 'draft'
  | 'validated'
  | 'archived'

interface DocumentTypeMeta {
  label: string
  icon: LucideIcon
  gradient: string
  solid: string
}

interface DocumentStatusMeta {
  label: string
  class: string
}

export const ALL_TYPES: DocType[] = [
  'facture',
  'cv',
  'paye',
  'document',
  'formulaire',
  'rapport',
]

export const CREATABLE_TYPES: DocType[] = [
  'facture',
  'cv',
  'paye',
  'document',
]

export const TYPE_META: Record<DocType, DocumentTypeMeta> = {
  facture: {
    label: tt("Facture"),
    icon: Receipt,
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    solid: '#10B981',
  },
  cv: {
    label: tt("CV"),
    icon: UserSquare2,
    gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
    solid: '#3B82F6',
  },
  paye: {
    label: tt("Fiche de paie"),
    icon: Wallet,
    gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
    solid: '#8B5CF6',
  },
  document: {
    label: tt("Document RH"),
    icon: FileText,
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    solid: '#F59E0B',
  },
  formulaire: {
    label: tt("Formulaire"),
    icon: FileText,
    gradient: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)',
    solid: '#EC4899',
  },
  rapport: {
    label: tt("Rapport"),
    icon: FileText,
    gradient: 'linear-gradient(135deg, #94A3B8 0%, #475569 100%)',
    solid: '#64748B',
  },
}

export const STATUS_META: Record<DocumentStatus, DocumentStatusMeta> = {
  draft: {
    label: tt("Brouillon"),
    class: 'tag',
  },
  validated: {
    label: tt("Validé"),
    class: 'tag-success',
  },
  archived: {
    label: tt("Archivé"),
    class: 'tag',
  },
}

/**
 * Le backend autorise un type libre.
 * Toute valeur non configurée conserve sa valeur backend comme libellé,
 * avec la présentation neutre du document RH.
 */
export function getDocumentTypeMeta(
  type: string | null | undefined,
): DocumentTypeMeta {
  if (type && type in TYPE_META) {
    return TYPE_META[type as DocType]
  }

  return TYPE_META.document
}

/**
 * Le backend autorise un statut libre.
 * Aucun statut inconnu ne peut provoquer un accès à `.class` sur undefined.
 */
export function getDocumentStatusMeta(
  status: string | null | undefined,
): DocumentStatusMeta {
  if (status && status in STATUS_META) {
    return STATUS_META[status as DocumentStatus]
  }

  return {
    label: status || '—',
    class: 'tag',
  }
}

export function formatDate(dateValue: string | Date | null | undefined): string {
  if (!dateValue) {
    return '—'
  }

  const date = new Date(dateValue)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return date.toLocaleDateString(appLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatSize(bytes: number | null | undefined): string {
  if (!bytes) {
    return '—'
  }

  if (bytes < 1024) {
    return `${bytes} B`
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function fileKey(file: File): string {
  return `${file.name}|${file.size}|${file.lastModified}`
}