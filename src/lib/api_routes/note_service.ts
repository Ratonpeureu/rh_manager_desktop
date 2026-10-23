import { api } from '@/lib/api';

export type NoteServicePriorite = 'basse' | 'normale' | 'haute' | 'urgente';

export type NoteServiceCibleType =
  | 'tous'
  | 'departements'
  | 'postes'
  | 'employes';

export type NoteServiceStatut = 'active' | 'retiree' | 'expiree';

export interface NoteService {
  id: string;
  entreprise_id?: string;

  titre: string;
  contenu: string;

  priorite: NoteServicePriorite | string;
  statut: NoteServiceStatut | string;

  date_debut: string;
  date_fin: string;

  cible_type: NoteServiceCibleType | string;
  cible_valeurs?: string[] | null;

  created_at?: string | null;
  created_by?: string | null;
  modifie_le?: string | null;
  modifie_par?: string | null;
  retiree_le?: string | null;
  retiree_par?: string | null;

  version?: number;
}

export interface NoteServiceCreatePayload {
  titre: string;
  contenu: string;
  date_fin: string;
  priorite?: NoteServicePriorite;
  date_debut?: string | null;
  cible_type?: NoteServiceCibleType;
  cible_valeurs?: string[] | null;
}

export interface NoteServiceUpdatePayload {
  titre?: string;
  contenu?: string;
  date_fin?: string;
  priorite?: NoteServicePriorite;
  cible_type?: NoteServiceCibleType;
  cible_valeurs?: string[] | null;
}

/** GET /api/notes-service?statut=active */
export async function listNotesService(
  statut?: NoteServiceStatut,
): Promise<NoteService[]> {
  return api('/api/notes-service', {
    query: statut ? { statut } : undefined,
    rawJson: true,
  });
}

/** POST /api/notes-service */
export async function createNoteService(
  payload: NoteServiceCreatePayload,
): Promise<NoteService> {
  return api('/api/notes-service', {
    method: 'POST',
    body: payload,
    rawJson: true,
  });
}

/** PATCH /api/notes-service/:note_id */
export async function updateNoteService(
  noteId: string,
  payload: NoteServiceUpdatePayload,
): Promise<NoteService> {
  return api(`/api/notes-service/${encodeURIComponent(noteId)}`, {
    method: 'PATCH',
    body: payload,
    rawJson: true,
  });
}

/** POST /api/notes-service/:note_id/retirer */
export async function retirerNoteService(
  noteId: string,
): Promise<{ message: string }> {
  return api(`/api/notes-service/${encodeURIComponent(noteId)}/retirer`, {
    method: 'POST',
    rawJson: true,
  });
}