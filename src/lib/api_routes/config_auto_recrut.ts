import { api } from "@/lib/api";

// ═══════════════════════════════════════════════════════════════════════
// AUTOMATISATIONS RECRUTEMENT
// Source de vérité : backend /api/recrutement/automation
// ═══════════════════════════════════════════════════════════════════════

const BASE = "/api/recrutement/automation";

// ── Templates ──────────────────────────────────────────────────────────

export interface AutomationTemplateBody {
  nom: string;
  trigger_type: string;
  sujet: string;
  corps_html: string;
  actif?: boolean;
}

export interface AutomationTemplate {
  id: string;
  entreprise_id: string;
  nom: string;
  trigger_type: string;
  sujet: string;
  corps_html: string;
  actif: boolean;
  is_default?: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export async function listerAutomationTemplates(): Promise<
  AutomationTemplate[]
> {
  return api(`${BASE}/templates`);
}

export async function creerAutomationTemplate(
  body: AutomationTemplateBody,
): Promise<AutomationTemplate> {
  return api(`${BASE}/templates`, {
    method: "POST",
    body,
  });
}

export async function editerAutomationTemplate(
  templateId: string,
  body: AutomationTemplateBody,
): Promise<AutomationTemplate> {
  return api(`${BASE}/templates/${encodeURIComponent(templateId)}`, {
    method: "PATCH",
    body,
  });
}

export async function supprimerAutomationTemplate(
  templateId: string,
): Promise<{ message: string }> {
  return api(`${BASE}/templates/${encodeURIComponent(templateId)}`, {
    method: "DELETE",
  });
}

// ── Règles ─────────────────────────────────────────────────────────────

export interface AutomationRegleBody {
  campagne_id?: string | null;
  trigger: string;
  conditions?: Record<string, any>;
  template_id: string;
  delai_minutes?: number;
  actif?: boolean;
}

export interface AutomationRegle {
  id: string;
  entreprise_id: string;
  campagne_id: string | null;
  trigger: string;
  conditions: Record<string, any>;
  template_id: string;
  delai_minutes: number;
  actif: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export async function listerAutomationRegles(
  campagneId?: string,
): Promise<AutomationRegle[]> {
  return api(`${BASE}/regles`, {
    query: { campagne_id: campagneId },
  });
}

export async function creerAutomationRegle(
  body: AutomationRegleBody,
): Promise<AutomationRegle> {
  return api(`${BASE}/regles`, {
    method: "POST",
    body,
  });
}

export async function editerAutomationRegle(
  regleId: string,
  body: AutomationRegleBody,
): Promise<AutomationRegle> {
  return api(`${BASE}/regles/${encodeURIComponent(regleId)}`, {
    method: "PATCH",
    body,
  });
}

export async function supprimerAutomationRegle(
  regleId: string,
): Promise<{ message: string }> {
  return api(`${BASE}/regles/${encodeURIComponent(regleId)}`, {
    method: "DELETE",
  });
}

// ── Journal / audit ────────────────────────────────────────────────────

export interface AutomationLog {
  id: string;
  entreprise_id: string;
  campagne_id: string;
  candidat_id?: string | null;
  session_id?: string | null;
  regle_id?: string | null;
  trigger: string;
  statut: string;
  scheduled_at?: string | null;
  sent_at?: string | null;
  erreur?: string | null;
  created_at?: string;
  [key: string]: any;
}

export async function listerAutomationLogs(
  campagneId?: string,
): Promise<AutomationLog[]> {
  return api(`${BASE}/logs`, {
    query: { campagne_id: campagneId },
  });
}

export async function annulerAutomationLog(
  logId: string,
): Promise<{ message: string }> {
  return api(`${BASE}/logs/${encodeURIComponent(logId)}/annuler`, {
    method: "POST",
  });
}

// ── Convocation entretien / ICS ────────────────────────────────────────

export interface PlanifierEntretienBody {
  creneau: string;
  duree_minutes?: number;
  lieu_ou_lien?: string;
}

export interface PlanifierEntretienResult {
  message: string;
  message_id: string;
  creneau: string;
}

export async function planifierEntretien(
  sessionId: string,
  body: PlanifierEntretienBody,
): Promise<PlanifierEntretienResult> {
  return api(
    `${BASE}/entretiens/${encodeURIComponent(sessionId)}/planifier`,
    {
      method: "POST",
      body,
    },
  );
}

// ── Boîte mail de campagne ─────────────────────────────────────────────

export interface MailboxMessage {
  sens: "recu" | "envoye";
  candidat_id?: string | null;
  sujet: string;
  extrait: string;
  date: string;
  expediteur?: string;
  destinataire?: string;
  pieces_jointes?: number;
  ics?: boolean;
  trigger?: string;
  statut?: string;
  [key: string]: any;
}

export interface MailboxCampagne {
  campagne_id: string;
  email_dedie: string;
  total: number;
  messages: MailboxMessage[];
}

export async function getMailboxCampagne(
  campagneId: string,
): Promise<MailboxCampagne> {
  return api(`${BASE}/campagnes/${encodeURIComponent(campagneId)}/mailbox`);
}