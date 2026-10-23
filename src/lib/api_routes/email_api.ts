import { api ,buildUrl,ApiError,getToken,downloadBase64 } from '@/lib/api'



// ═══════════════════════════════════════════════════════════════════════
// RH EMAILS
// ═══════════════════════════════════════════════════════════════════════
export type EmailFolder = "inbox" | "sent" | "unread" | "all";

export interface RhEmail {
    id: string;
    sender: string;
    recipient: string;
    subject: string;
    body: string;
    timestamp: string;
    is_read: boolean;
}

export interface RhEmailStats {
    total: number;
    unread: number;
    sent: number;
    received: number;
}

export interface RhContact {
    id: string;
    nom: string;
    prenom: string;
    poste?: string;
    departement?: string;
    email_interne: string;
}

export async function rhEmailsList(
    folder: EmailFolder = "all",
    limit: number = 5,
    offset: number = 0,
): Promise<RhEmail[]> {
    return api("/api/rh/emails", { query: { folder, limit, offset }, rawJson: true });
}

export async function rhEmailsStats(): Promise<RhEmailStats> {
    return api("/api/rh/emails/stats", { rawJson: true });
}


export async function rhEmailsUnreadCount(): Promise<{ unread: number }> {
    return api("/api/rh/emails/unread-count", { rawJson: true });
}

export async function rhEmailsSend(payload: {
    recipient: string;
    subject: string;
    body: string;
}) {
    return api("/api/rh/emails/send", {
        method: "POST",
        body: payload,
        rawJson: true,
    });
}

export async function rhEmailsMarkRead(id: string) {
    return api(`/api/rh/emails/${id}/read`, { method: "PATCH", rawJson: true });
}

export async function rhEmailsContacts(q?: string): Promise<RhContact[]> {
    return api("/api/rh/emails/contacts", { query: { q }, rawJson: true });
}




// ═══════════════════════════════════════════════════════════════════════
// EMAIL ATTACHMENTS
// ═══════════════════════════════════════════════════════════════════════

export interface AttachmentMeta {
    id: string;
    filename: string;
    size_bytes: number;
    size_human: string;
    mime_type: string;
    created_at: string;
}

export interface SendWithFilesResult {
    message: string;
    email_id: string;
    attachments: AttachmentMeta[];
    errors: { filename: string; error: string }[];
}

// Envoyer un email avec pièces jointes (multipart/form-data)
export async function rhEmailsSendWithFiles(
    recipient: string,
    subject: string,
    body: string,
    files: File[],
): Promise<SendWithFilesResult> {
    const fd = new FormData();
    fd.append("recipient", recipient);
    fd.append("subject", subject);
    fd.append("body", body);
    for (const f of files) {
        fd.append("files", f);
    }
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;

    const res = await fetch(buildUrl("/api/rh/emails/send-with-files"), {
        method: "POST",
        headers,
        body: fd,
        credentials: "include",
    });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(
            data.detail || data.message || `Erreur ${res.status}`,
            res.status,
            data,
        );
    }
    return res.json();
}

// Lister les pièces jointes d’un email
export async function rhEmailsGetAttachments(
    emailId: string,
): Promise<AttachmentMeta[]> {
    return api(`/api/rh/emails/${emailId}/attachments`, { rawJson: true });
}

// Télécharger une pièce jointe (renvoie un blob)
export async function rhEmailsDownloadAttachment(
    attachmentId: string,
): Promise<Blob> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;
    const res = await fetch(
        buildUrl(`/api/rh/emails/attachments/${attachmentId}/download`),
        {
            headers,
            credentials: "include",
        },
    );
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(
            data.detail || data.message || `Erreur ${res.status}`,
            res.status,
            data,
        );
    }
    return res.blob();
}

// Supprimer une pièce jointe (optionnel)
export async function rhEmailsDeleteAttachment(
    attachmentId: string,
): Promise<{ message: string }> {
    return api(`/api/rh/emails/attachments/${attachmentId}`, {
        method: "DELETE",
        rawJson: true,
    });
}




// ═══════════════════════════════════════════════════════════════════════
// SECURE SEND — Messagerie E2E chiffrée (modèle Tutanota)
// Le serveur ne voit jamais le code de déchiffrement.
// ═══════════════════════════════════════════════════════════════════════

export interface SecurePackageMeta {
    id: string;
    sender: string;
    recipient: string;
    subject_hint: string;
    sent_at: string;
    expires_at: string | null;
    is_opened: boolean;
    opened_at: string | null;
    download_count: number;
    max_downloads: number;
    downloads_remaining: number;
    is_revoked: boolean;
    is_expired: boolean;
    failed_attempts: number;
    status:
        | "en attente"
        | "ouvert"
        | "révoqué"
        | "expiré"
        | "verrouillé"
        | "épuisé";
}

export interface SecureAttachment {
    filename: string;
    mime_type: string;
    size_bytes: number;
    content_b64?: string;
    download_required?: boolean;
}

export interface OpenedPackage {
    package_id: string;
    subject: string;
    body: string;
    sender: string;
    sent_at: string;
    downloads_remaining: number;
    attachments_oversized: boolean;
    attachments: SecureAttachment[];
    warning?: string;
}

export interface SendSecureRequest {
    recipient: string;
    subject: string;
    body?: string;
    doc_ids?: string[];
    expires_hours?: number;
    max_downloads?: number;
}

export interface SendSecureResult {
    package_id: string;
    decrypt_code: string;
    expires_at: string;
    max_downloads: number;
    attachments_count: number;
    warning: string;
}

// ── Expéditeur ────────────────────────────────────────────────────────

export async function secureSend(
    payload: SendSecureRequest,
    secretPhrase: string,
): Promise<SendSecureResult> {
    return api("/api/secure-send/send", {
        method: "POST",
        body: payload,
        secretPhrase,
        rawJson: true,
    });
}

export async function secureListSent(): Promise<SecurePackageMeta[]> {
    return api("/api/secure-send/sent", { rawJson: true });
}

export async function secureRevoke(
    packageId: string,
): Promise<{ message: string }> {
    return api(`/api/secure-send/sent/${packageId}/revoke`, {
        method: "DELETE",
        rawJson: true,
    });
}

// ── Destinataire ──────────────────────────────────────────────────────

export async function secureListReceived(): Promise<SecurePackageMeta[]> {
    return api("/api/secure-send/received", { rawJson: true });
}

export async function secureOpen(
    packageId: string,
    decryptCode: string,
): Promise<OpenedPackage> {
    return api(`/api/secure-send/received/${packageId}/open`, {
        method: "POST",
        body: { decrypt_code: decryptCode.trim().toUpperCase() },
        rawJson: true,
    });
}

// ── Utilitaires ───────────────────────────────────────────────────────

export async function secureDownloadAttachment(
    packageId: string,
    filename: string,
    decryptCode: string,
): Promise<Blob> {
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;

    const res = await fetch(
        buildUrl(`/api/secure-send/received/${packageId}/attachment`, {
            filename,
            decrypt_code: decryptCode.trim().toUpperCase(),
        }),
        { headers, credentials: "include" },
    );

    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(
            data.detail || data.message || `Erreur ${res.status}`,
            res.status,
            data,
        );
    }
    return res.blob();
}

export function secureDownloadFromBase64(attachment: SecureAttachment): void {
    if (!attachment.content_b64) {
        throw new Error(
            "Pas de contenu base64 — utilisez secureDownloadAttachment()",
        );
    }
    downloadBase64(
        attachment.content_b64,
        attachment.filename,
        attachment.mime_type,
    );
}

export function validateDecryptCode(code: string): boolean {
    const normalized = code.trim().toUpperCase().replace(/\s/g, "");
    const parts = normalized.split("-");
    if (parts.length !== 4) return false;
    const validChar = /^[A-Z2-9]{4}$/;
    return parts.every((p) => validChar.test(p));
}



// ═══════════════════════════════════════════════════════════════════════
// RH EMAILS – Envoi à tous les employés (multipart)
// ═══════════════════════════════════════════════════════════════════════

export async function rhEmailsSendToAll(
    subject: string,
    body: string,
    files?: File[],
): Promise<{ message: string; count: number }> {
    const fd = new FormData();
    fd.append("subject", subject);
    fd.append("body", body);
    if (files) {
        for (const f of files) {
            fd.append("files", f);
        }
    }
    // Comme il s’agit d’un FormData, on utilise rawFetch directement
    const t = getToken();
    const headers: Record<string, string> = {};
    if (t) headers["Authorization"] = `Bearer ${t}`;

    const res = await fetch(buildUrl("/api/rh/emails/send-to-all"), {
        method: "POST",
        headers,
        body: fd,
        credentials: "include",
    });
    if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new ApiError(
            data.detail || data.message || `Erreur ${res.status}`,
            res.status,
            data,
        );
    }
    return res.json();
}

export async function rhEmailsSearch(params: {
    folder?: EmailFolder;
    q?: string;
    date_from?: string;
    date_to?: string;
    statut?: 'read' | 'unread';
    limit?: number;
    offset?: number;
}): Promise<RhEmail[]> {
    return api('/api/rh/emails', {
        query: {
            folder: params.folder,
            q: params.q,
            date_from: params.date_from,
            date_to: params.date_to,
            statut: params.statut,
            limit: params.limit ?? 5,
            offset: params.offset ?? 0,
        },
        rawJson: true,
    });
}

export async function rhEmailsDelete(id: string): Promise<void> {
    await api(`/api/rh/emails/${id}`, { method: 'DELETE', rawJson: true });
}

export async function rhEmailsBulkDelete(
    ids: string[],
): Promise<{ deleted: number; ignored: number }> {
    return api('/api/rh/emails/bulk-delete', {
        method: 'POST',
        body: { ids },
        rawJson: true,
    });
}

