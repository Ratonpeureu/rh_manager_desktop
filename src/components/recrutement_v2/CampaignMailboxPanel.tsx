import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Inbox,
  Loader2,
  Paperclip,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  getMailboxCampagne,
  type MailboxCampagne,
  type MailboxMessage,
} from "@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function formatDateTime(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString(appLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CampaignMailboxPanel({
  campagneId,
}: {
  campagneId: string;
}) {
  const [mailbox, setMailbox] = useState<MailboxCampagne | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        setMailbox(await getMailboxCampagne(campagneId));
      } catch (error) {
        setMailbox(null);
        toast.error(
          error instanceof Error
            ? error.message
            : tt("Impossible de charger la boîte mail."),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [campagneId],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-ink-500">
        <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-600" />{tt("Chargement de la boîte mail…")}</div>
    );
  }

  if (!mailbox) {
    return (
      <EmptyState
        icon={Inbox}
        title={tt("Boîte mail indisponible")}
        description={tt("Le statut de disponibilité est transmis .")}
      />
    );
  }

  return (
    <Panel
      title={tt("Messages de campagne")}
      subtitle={tt("{{count}} message(s) · {{email_dedie}}", { count: mailbox.total, email_dedie: mailbox.email_dedie })}
      action={
        <Button
          variant="outline"
          size="sm"
          loading={refreshing}
          onClick={() => void load(true)}
        >
          {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser")}</Button>
      }
    >
      {mailbox.messages.length ? (
        <div className="divide-y divide-ink-150 overflow-hidden rounded-md border border-ink-200">
          {mailbox.messages.map((message, index) => (
            <MailboxRow
              key={`${message.date}-${message.candidat_id ?? "message"}-${index}`}
              message={message}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title={tt("Aucun message")}
          description={tt("Aucun message n’a été renvoyé  pour cette campagne.")}
        />
      )}
    </Panel>
  );
}

function MailboxRow({ message }: { message: MailboxMessage }) {
  const received = message.sens === "recu";
  const contact = received
    ? message.expediteur || "Expéditeur non renseigné"
    : message.destinataire || "Destinataire non renseigné";

  return (
    <article className="flex flex-col gap-4 bg-white px-4 py-4 transition-colors hover:bg-accent-50/40 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border shadow-flat ${
            received
              ? "border-accent-200 bg-accent-50 text-accent-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {received ? (
            <ArrowDownLeft className="h-4 w-4" />
          ) : (
            <ArrowUpRight className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={received ? "tag-accent" : "tag-success"}>
              {received ? tt("Reçu") : tt("Envoyé")}
            </span>

            {message.ics && (
              <span className="tag">
                <CalendarDays className="h-3 w-3" />{tt("ICS")}</span>
            )}

            {!!message.pieces_jointes && (
              <span className="tag">
                <Paperclip className="h-3 w-3" />
                {message.pieces_jointes}
              </span>
            )}
          </div>

          <p className="mt-2 truncate text-xs font-semibold text-ink-600">
            {contact}
          </p>
          <h3 className="mt-1 text-base font-semibold text-ink-900">
            {message.sujet || tt("Sans sujet")}
          </h3>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">
            {message.extrait || "—"}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {message.trigger && <span className="tag">{message.trigger}</span>}
            {message.statut && <span className="tag">{message.statut}</span>}
            {message.candidat_id && (
              <span className="tag">{message.candidat_id}</span>
            )}
          </div>
        </div>
      </div>

      <time className="shrink-0 text-xs font-medium text-ink-500">
        {formatDateTime(message.date)}
      </time>
    </article>
  );
}