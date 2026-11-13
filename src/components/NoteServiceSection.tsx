import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CircleAlert,
  Clock3,
  Edit3,
  Eye,
  FileText,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import {
  createNoteService,
  listNotesService,
  retirerNoteService,
  updateNoteService,
  type NoteService,
  type NoteServiceCibleType,
  type NoteServiceCreatePayload,
  type NoteServicePriorite,
  type NoteServiceStatut,
} from '@/lib/api_routes/note_service';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { LoadingBlock, Spinner } from '@/components/ui/Spinner';
import { EmptyState, PageHeader } from '@/components/Helper';
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

type FilterStatus = 'toutes' | NoteServiceStatut;

type NoteFormState = {
  titre: string;
  contenu: string;
  priorite: NoteServicePriorite;
  date_debut: string;
  date_fin: string;
  cible_type: NoteServiceCibleType;
  cible_valeurs_text: string;
};

const PRIORITIES: Array<{
  value: NoteServicePriorite;
  label: string;
  color: string;
  bg: string;
}> = [
  {
    value: 'normale',
    label: tt("Normale"),
    color: '#494638',
    bg: '#F5F3E8',
  },
  {
    value: 'haute',
    label: tt("Haute"),
    color: '#9A3412',
    bg: '#FFEDD5',
  },
  {
    value: 'urgente',
    label: tt("Urgente"),
    color: '#B91C1C',
    bg: '#FEE2E2',
  },
  {
    value: 'basse',
    label: tt("Faible"),
    color: '#475569',
    bg: '#E2E8F0',
  },
];

const CIBLES: Array<{
  value: NoteServiceCibleType;
  label: string;
  helper: string;
  placeholder: string;
}> = [
  {
    value: 'tous',
    label: tt("Tous les employés"),
    helper: 'La note sera visible par l’ensemble des employés.',
    placeholder: '',
  },
  {
    value: 'departements',
    label: tt("Départements ciblés"),
    helper: 'Indiquez un ou plusieurs départements, séparés par une virgule.',
    placeholder: tt("Ex. Commercial, Informatique, Finance"),
  },
  {
    value: 'postes',
    label: tt("Postes ciblés"),
    helper: 'Indiquez un ou plusieurs postes, séparés par une virgule.',
    placeholder: tt("Ex. Manager, Comptable, Développeur"),
  },
  {
    value: 'employes',
    label: tt("Employés ciblés"),
    helper: 'Indiquez les identifiants employés, séparés par une virgule.',
    placeholder: tt("Ex. emp_001, emp_002, emp_003"),
  },
];

function createDefaultForm(): NoteFormState {
  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    titre: '',
    contenu: '',
    priorite: 'normale',
    date_debut: toDateTimeLocal(now.toISOString()),
    date_fin: toDateTimeLocal(end.toISOString()),
    cible_type: 'tous',
    cible_valeurs_text: '',
  };
}

function toDateTimeLocal(value?: string | null): string {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);

  return localDate.toISOString().slice(0, 16);
}

function toIsoDate(value: string): string {
  return new Date(value).toISOString();
}

function formatDate(value?: string | null, withTime = true): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString(appLocale(), {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    ...(withTime
      ? {
          hour: '2-digit',
          minute: '2-digit',
        }
      : {}),
  });
}

function parseTargets(value: string): string[] {
  return value
    .split(/[\n,;]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getPriorityStyle(priority: string) {
  return (
    PRIORITIES.find((item) => item.value === priority) ?? PRIORITIES[0]
  );
}

function getStatusStyle(status: string): {
  label: string;
  color: string;
  bg: string;
} {
  switch (status) {
    case 'active':
      return { label: tt("Active"), color: '#047857', bg: '#D1FAE5' };
    case 'retiree':
      return { label: tt("Retirée"), color: '#991B1B', bg: '#FEE2E2' };
    case 'expiree':
      return { label: tt("Expirée"), color: '#475569', bg: '#E2E8F0' };
    default:
      return { label: status || '—', color: '#494638', bg: '#F5F3E8' };
  }
}

function getCibleLabel(note: NoteService): string {
  const cible = CIBLES.find((item) => item.value === note.cible_type);

  if (!cible) return 'Cible non définie';

  if (note.cible_type === 'tous') return cible.label;

  const count = note.cible_valeurs?.length ?? 0;

  return `${cible.label} · ${count} sélection${count > 1 ? 's' : ''}`;
}

export function NoteServiceSection() {
  const [notes, setNotes] = useState<NoteService[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<FilterStatus>('toutes');
  const [search, setSearch] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteService | null>(null);
  const [previewNote, setPreviewNote] = useState<NoteService | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadNotes = useCallback(async () => {
    setLoading(true);

    try {
      const result = await listNotesService(
        status === 'toutes' ? undefined : status,
      );

      setNotes(Array.isArray(result) ? result : []);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Impossible de charger les notes de service.';

      toast.error(message);
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const filteredNotes = useMemo(() => {
    const normalizedQuery = search.trim().toLocaleLowerCase('fr-FR');

    if (!normalizedQuery) return notes;

    return notes.filter((note) =>
      `${note.titre} ${note.contenu} ${note.priorite} ${note.statut}`
        .toLocaleLowerCase('fr-FR')
        .includes(normalizedQuery),
    );
  }, [notes, search]);

  const counters = useMemo(
    () => ({
      toutes: notes.length,
      active: notes.filter((note) => note.statut === 'active').length,
      retiree: notes.filter((note) => note.statut === 'retiree').length,
      expiree: notes.filter((note) => note.statut === 'expiree').length,
    }),
    [notes],
  );

  const openCreate = () => {
    setEditingNote(null);
    setShowEditor(true);
  };

  const openEdit = (note: NoteService) => {
    setEditingNote(note);
    setShowEditor(true);
  };

  const removeNote = async (note: NoteService) => {
    const accepted = window.confirm(
      tt("Retirer la note « {{titre}} » ?\n\nElle ne sera plus visible par les employés.", { titre: note.titre }),
    );

    if (!accepted) return;

    setRemovingId(note.id);

    try {
      await retirerNoteService(note.id);

      toast.success(tt("Note de service retirée"));
      await loadNotes();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible de retirer cette note."),
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={tt("Communication interne")}
        title={tt("Notes de")}
        highlight="service"
        subtitle={tt("Créez, ciblez et suivez les communications visibles par les employés.")}
        glow="rgba(245,197,24,0.34)"
        icon={Megaphone}
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => void loadNotes()} disabled={loading} className="btn-outline">
              {loading ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <RefreshCw className="h-4 w-4" strokeWidth={2.6} />
              )}{tt("Actualiser")}</Button>

            <Button onClick={openCreate} className="btn-accent">
              <Plus className="h-4 w-4" strokeWidth={2.8} />{tt("Nouvelle note")}</Button>
          </div>
        }
      />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <NoteCounter
          label={tt("Toutes les notes")}
          value={counters.toutes}
          Icon={FileText}
          color="#494638"
          background="#F5F3E8"
        />
        <NoteCounter
          label={tt("Actives")}
          value={counters.active}
          Icon={BellRing}
          color="#047857"
          background="#D1FAE5"
        />
        <NoteCounter
          label={tt("Retirées")}
          value={counters.retiree}
          Icon={Trash2}
          color="#991B1B"
          background="#FEE2E2"
        />
        <NoteCounter
          label={tt("Expirées")}
          value={counters.expiree}
          Icon={Clock3}
          color="#475569"
          background="#E2E8F0"
        />
      </section>

      <section className="panel flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
        <Field label={tt("État")} className="lg:w-[210px]">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as FilterStatus)}
            className="h-10 w-full rounded-md border-2 border-ink-200 bg-white px-3 text-sm font-semibold text-ink-900 shadow-flat focus:border-accent-400 focus:outline-none"
          >
            <option value="toutes">{tt("Toutes les notes")}</option>
            <option value="active">{tt("Notes actives")}</option>
            <option value="retiree">{tt("Notes retirées")}</option>
            <option value="expiree">{tt("Notes expirées")}</option>
          </select>
        </Field>

        <Field label={tt("Rechercher")} className="flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tt("Titre, contenu, priorité…")}
              className="ps-9"
            />
          </div>
        </Field>
      </section>

      {loading ? (
        <LoadingBlock label={tt("Chargement des notes de service…")} />
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={tt("Aucune note de service")}
          text={
            status === 'active'
              ? tt("Aucune note active ne sera affichée aux employés.")
              : tt("Créez votre première note de service pour communiquer avec vos équipes.")
          }
        />
      ) : (
        <section className="space-y-3">
          {filteredNotes.map((note) => (
            <NoteRow
              key={note.id}
              note={note}
              removing={removingId === note.id}
              onPreview={() => setPreviewNote(note)}
              onEdit={() => openEdit(note)}
              onRemove={() => void removeNote(note)}
            />
          ))}
        </section>
      )}

      {showEditor && (
        <NoteServiceEditorModal
          note={editingNote}
          onClose={() => {
            setShowEditor(false);
            setEditingNote(null);
          }}
          onSaved={async () => {
            setShowEditor(false);
            setEditingNote(null);
            await loadNotes();
          }}
        />
      )}

      {previewNote && (
        <NoteServicePreviewModal
          note={previewNote}
          onClose={() => setPreviewNote(null)}
          onEdit={() => {
            setPreviewNote(null);
            openEdit(previewNote);
          }}
        />
      )}
    </div>
  );
}

function NoteCounter({
  label,
  value,
  Icon,
  color,
  background,
}: {
  label: string;
  value: number;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  color: string;
  background: string;
}) {
  return (
    <div className="panel relative overflow-hidden p-4">
      <div
        className="absolute end-0 top-0 h-16 w-16 rounded-es-[40px]"
        style={{ background }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="label-micro">{label}</p>
          <p className="mt-1 font-display text-3xl text-ink-900">{value}</p>
        </div>

        <span
          className="flex h-10 w-10 items-center justify-center rounded-md border"
          style={{ color, background, borderColor: `${color}30` }}
        >
          <Icon className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </div>
    </div>
  );
}

function NoteRow({
  note,
  removing,
  onPreview,
  onEdit,
  onRemove,
}: {
  note: NoteService;
  removing: boolean;
  onPreview: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const priority = getPriorityStyle(note.priorite);
  const status = getStatusStyle(note.statut);

  return (
    <article className="panel overflow-hidden p-0" data-ctx="note" data-id={note.id} data-label={note.titre}>
      <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div
          className="hidden h-12 w-1 shrink-0 rounded-full lg:block"
          style={{ background: priority.color }}
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
              style={{ color: priority.color, background: priority.bg }}
            >
              {note.priorite === 'urgente' ? (
                <AlertTriangle className="h-3 w-3" />
              ) : note.priorite === 'haute' ? (
                <CircleAlert className="h-3 w-3" />
              ) : (
                <BellRing className="h-3 w-3" />
              )}
              {priority.label}
            </span>

            <span
              className="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
              style={{ color: status.color, background: status.bg }}
            >
              {status.label}
            </span>
          </div>

          <h3 className="mt-2 truncate text-base font-bold text-ink-900">
            {note.titre}
          </h3>

          <p className="mt-1 line-clamp-2 text-sm text-ink-600">
            {note.contenu}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {getCibleLabel(note)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon />{tt("Du")}{" "}{formatDate(note.date_debut, false)} au{' '}
              {formatDate(note.date_fin, false)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onPreview}
            className="inline-flex h-10 items-center gap-2 rounded-md border-2 border-ink-200 bg-white px-3 text-sm font-semibold text-ink-700 shadow-flat transition-colors hover:border-ink-400 hover:text-ink-900"
          >
            <Eye className="h-4 w-4" />{tt("Voir")}</button>

          {note.statut === 'active' && (
            <>
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border-2 border-ink-200 bg-white text-ink-700 shadow-flat transition-colors hover:border-accent-400 hover:text-ink-900"
                aria-label={tt("Modifier {{titre}}", { titre: note.titre })}
                title={tt("Modifier")}
              >
                <Edit3 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onRemove}
                disabled={removing}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border-2 border-red-200 bg-white text-red-600 shadow-flat transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                aria-label={tt("Retirer {{titre}}", { titre: note.titre })}
                title={tt("Retirer")}
              >
                {removing ? (
                  <Spinner className="h-4 w-4" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function NoteServiceEditorModal({
  note,
  onClose,
  onSaved,
}: {
  note: NoteService | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const isEditing = Boolean(note);

  const [form, setForm] = useState<NoteFormState>(() => {
    if (!note) return createDefaultForm();

    return {
      titre: note.titre,
      contenu: note.contenu,
      priorite: (note.priorite as NoteServicePriorite) || 'normale',
      date_debut: toDateTimeLocal(note.date_debut),
      date_fin: toDateTimeLocal(note.date_fin),
      cible_type: (note.cible_type as NoteServiceCibleType) || 'tous',
      cible_valeurs_text: (note.cible_valeurs ?? []).join(', '),
    };
  });

  const [saving, setSaving] = useState(false);

  const updateField = <Key extends keyof NoteFormState>(
    key: Key,
    value: NoteFormState[Key],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    const title = form.titre.trim();
    const content = form.contenu.trim();

    if (!title) {
      toast.error(tt("Le titre est obligatoire."));
      return;
    }

    if (!content) {
      toast.error(tt("Le contenu est obligatoire."));
      return;
    }

    if (!form.date_fin) {
      toast.error(tt("La date de fin est obligatoire."));
      return;
    }

    const startAt = form.date_debut
      ? new Date(form.date_debut).getTime()
      : Date.now();

    const endAt = new Date(form.date_fin).getTime();

    if (Number.isNaN(endAt) || endAt <= Date.now()) {
      toast.error(tt("La date de fin doit être dans le futur."));
      return;
    }

    if (endAt <= startAt) {
      toast.error(tt("La date de fin doit être après la date de début."));
      return;
    }

    const targets =
      form.cible_type === 'tous'
        ? null
        : parseTargets(form.cible_valeurs_text);

    if (form.cible_type !== 'tous' && targets.length === 0) {
      toast.error(tt("Ajoutez au moins une cible pour cette note."));
      return;
    }

    setSaving(true);

    try {
      if (note) {
        await updateNoteService(note.id, {
          titre: title,
          contenu: content,
          priorite: form.priorite,
          date_fin: toIsoDate(form.date_fin),
          cible_type: form.cible_type,
          cible_valeurs: targets,
        });

        toast.success(tt("Note de service modifiée"));
      } else {
        const payload: NoteServiceCreatePayload = {
          titre: title,
          contenu: content,
          priorite: form.priorite,
          date_debut: form.date_debut ? toIsoDate(form.date_debut) : null,
          date_fin: toIsoDate(form.date_fin),
          cible_type: form.cible_type,
          cible_valeurs: targets,
        };

        await createNoteService(payload);

        toast.success(tt("Note de service publiée"));
      }

      await onSaved();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : tt("Impossible d’enregistrer la note."),
      );
    } finally {
      setSaving(false);
    }
  };

  const cible = CIBLES.find((item) => item.value === form.cible_type) ?? CIBLES[0];

  return (
    <ModalFrame
      title={isEditing ? tt("Modifier la note de service") : tt("Nouvelle note de service")}
      subtitle={
        isEditing
          ? tt("Modifiez le message, la période de diffusion ou les cibles.")
          : tt("La note apparaîtra dans le bandeau de communication des employés ciblés.")
      }
      Icon={isEditing ? Edit3 : Megaphone}
      onClose={onClose}
    >
      <div className="space-y-5">
        <Field label={tt("Titre de la note")}>
          <Input
            value={form.titre}
            onChange={(event) => updateField('titre', event.target.value)}
            placeholder={tt("Ex. Fermeture exceptionnelle des bureaux")}
            maxLength={180}
          />
        </Field>

        <Field label={tt("Contenu")}>
          <textarea
            value={form.contenu}
            onChange={(event) => updateField('contenu', event.target.value)}
            placeholder={tt("Rédigez la communication qui sera visible par les employés…")}
            rows={6}
            maxLength={4000}
            className="w-full resize-y rounded-md border-2 border-ink-200 bg-white px-3 py-2.5 text-sm leading-6 text-ink-900 shadow-flat outline-none transition-colors placeholder:text-ink-400 focus:border-accent-400"
          />
          <div className="mt-1 flex justify-end text-[11px] text-ink-400">
            {form.contenu.length} / 4000
          </div>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label={tt("Priorité")}>
            <select
              value={form.priorite}
              onChange={(event) =>
                updateField(
                  'priorite',
                  event.target.value as NoteServicePriorite,
                )
              }
              className="h-10 w-full rounded-md border-2 border-ink-200 bg-white px-3 text-sm font-semibold text-ink-900 shadow-flat focus:border-accent-400 focus:outline-none"
            >
              {PRIORITIES.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </select>
          </Field>

          {!isEditing && (
            <Field label={tt("Début de diffusion")}>
              <Input
                type="datetime-local"
                value={form.date_debut}
                onChange={(event) => updateField('date_debut', event.target.value)}
              />
            </Field>
          )}

          <Field label={tt("Fin de diffusion")}>
            <Input
              type="datetime-local"
              value={form.date_fin}
              onChange={(event) => updateField('date_fin', event.target.value)}
            />
          </Field>
        </div>

        <section className="rounded-md border-2 border-ink-150 bg-ink-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-accent-600" />
            <span className="text-sm font-bold text-ink-900">{tt("Destinataires")}</span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CIBLES.map((item) => {
              const active = form.cible_type === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    updateField('cible_type', item.value);

                    if (item.value === 'tous') {
                      updateField('cible_valeurs_text', '');
                    }
                  }}
                  className="rounded-md border-2 p-3 text-start transition-colors"
                  style={{
                    background: active ? '#FFF8D6' : '#FFFFFF',
                    borderColor: active ? '#F5C518' : '#EAE7D8',
                  }}
                >
                  <span className="block text-sm font-bold text-ink-900">
                    {item.label}
                  </span>
                  <span className="mt-1 block text-[11px] leading-4 text-ink-500">
                    {item.helper}
                  </span>
                </button>
              );
            })}
          </div>

          {form.cible_type !== 'tous' && (
            <div className="mt-4">
              <Field label={cible.label}>
                <textarea
                  value={form.cible_valeurs_text}
                  onChange={(event) =>
                    updateField('cible_valeurs_text', event.target.value)
                  }
                  placeholder={cible.placeholder}
                  rows={3}
                  className="w-full resize-y rounded-md border-2 border-ink-200 bg-white px-3 py-2.5 text-sm text-ink-900 shadow-flat outline-none transition-colors placeholder:text-ink-400 focus:border-accent-400"
                />
              </Field>

              <p className="mt-2 text-[11px] text-ink-500">{tt("Une valeur par ligne ou plusieurs valeurs séparées par une virgule.")}</p>
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse justify-between gap-3 border-t border-ink-150 pt-5 sm:flex-row sm:items-center">
          <p className="text-[11px] leading-4 text-ink-500">{tt("Les employés ciblés verront la note tant qu’elle est active et que sa date de fin n’est pas dépassée.")}</p>

          <div className="flex items-center justify-end gap-2">
            <Button onClick={onClose} disabled={saving} className="btn-outline">
              <X className="h-4 w-4" />{tt("Annuler")}</Button>

            <Button onClick={() => void save()} disabled={saving} className="btn-accent">
              {saving ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" strokeWidth={2.6} />
              )}
              {isEditing ? tt("Enregistrer") : tt("Publier")}
            </Button>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}

function NoteServicePreviewModal({
  note,
  onClose,
  onEdit,
}: {
  note: NoteService;
  onClose: () => void;
  onEdit: () => void;
}) {
  const priority = getPriorityStyle(note.priorite);
  const status = getStatusStyle(note.statut);

  return (
    <ModalFrame
      title={tt("Aperçu de la note")}
      subtitle={tt("Voici le contenu que les employés ciblés recevront dans leur espace.")}
      Icon={Eye}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <article className="overflow-hidden rounded-lg border-2 border-ink-150 bg-white">
        <div
          className="flex items-center gap-2 px-4 py-3"
          style={{ background: priority.bg, borderBottom: `1px solid ${priority.color}25` }}
        >
          <Megaphone className="h-4 w-4" style={{ color: priority.color }} />

          <span
            className="rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wider"
            style={{ background: priority.color, color: '#FFFFFF' }}
          >{tt("Note de service")}</span>

          <span className="text-[11px] font-semibold" style={{ color: priority.color }}>
            {priority.label}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold text-ink-900">{note.titre}</h3>

            <span
              className="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider"
              style={{ color: status.color, background: status.bg }}
            >
              {status.label}
            </span>
          </div>

          <p className="mt-2 text-[11px] text-ink-500">{tt("Active du {{formatDate}} au {{formatDate2}}", { formatDate: formatDate(note.date_debut), formatDate2: formatDate(note.date_fin) })}</p>

          <div className="my-5 h-px bg-ink-150" />

          <p className="whitespace-pre-wrap text-sm leading-7 text-ink-700">
            {note.contenu}
          </p>

          <div className="mt-6 rounded-md border border-ink-150 bg-ink-50 p-3 text-[12px] text-ink-600">
            <span className="font-bold text-ink-800">{tt("Visibilité :")}{" "}</span>
            {getCibleLabel(note)}
          </div>
        </div>
      </article>

      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose} className="btn-outline">{tt("Fermer")}</Button>

        {note.statut === 'active' && (
          <Button onClick={onEdit} className="btn-accent">
            <Edit3 className="h-4 w-4" />{tt("Modifier")}</Button>
        )}
      </div>
    </ModalFrame>
  );
}

function ModalFrame({
  title,
  subtitle,
  Icon,
  children,
  onClose,
  maxWidth = 'max-w-3xl',
}: {
  title: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  children: React.ReactNode;
  onClose: () => void;
  maxWidth?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15,14,10,0.48)' }}
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`panel relative max-h-[92vh] w-full ${maxWidth} overflow-y-auto p-0 animate-slide-up`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 border-b border-ink-150 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-100 text-accent-700">
                <Icon className="h-5 w-5" strokeWidth={2.4} />
              </span>

              <div className="min-w-0">
                <h2 className="text-lg font-bold text-ink-900">{title}</h2>
                <p className="mt-0.5 text-[12px] leading-5 text-ink-500">
                  {subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-ink-200 bg-white text-ink-500 shadow-flat transition-colors hover:text-ink-900"
              aria-label={tt("Fermer")}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}

function CalendarIcon() {
  return <Clock3 className="h-3.5 w-3.5" />;
}