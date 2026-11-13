import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Inbox,
  Loader2,
  Mail,
  Paperclip,
  RefreshCw } from
"lucide-react";
import toast from "react-hot-toast";
import {
  getMailboxCampagne,
  type MailboxCampagne,
  type MailboxMessage } from
"@/lib/api_routes/config_auto_recrut";
import { Button } from "@/components/ui/Button";
import { EmptyState, Panel } from "@/components/ui/Panel";
import { errorMessage, formatDateTime } from "./recrutementDisplay";
import { tt } from '@/i18n/translate';

export function CampaignMailboxPanel({ campagneId }: {campagneId: string;}) {
  const [mailbox, setMailbox] = useState<MailboxCampagne | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);else
      setLoading(true);
      try {
        setMailbox(await getMailboxCampagne(campagneId));
      } catch (error) {
        setMailbox(null);
        toast.error(errorMessage(error, "Impossible de charger la boîte mail."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [campagneId]
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <Panel>
        <div className="flex items-center justify-center py-20 text-sm text-ink-500">
          <Loader2 className="me-2 h-5 w-5 animate-spin text-accent-600" />{tt("Chargement de la boîte mail…")}</div>
      </Panel>);

  }

  if (!mailbox) {
    return (
      <Panel>
        <EmptyState
          icon={Inbox}
          title={tt("Boîte mail indisponible")}
          description={tt("Le statut de disponibilité est transmis .")}
          action={
          <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-3.5 w-3.5" />{tt("Réessayer")}</Button>
          } />
        
      </Panel>);

  }

  return (
    <Panel
      title={tt("Messages de campagne")}
      subtitle={
      <span className="inline-flex flex-wrap items-center gap-2">
          <span>{tt("{{count}} message(s)", { count: mailbox.total })}</span>
          <span className="inline-flex items-center gap-1 font-medium text-accent-800">
            <Mail className="h-3.5 w-3.5" />
            {mailbox.email_dedie}
          </span>
        </span>
      }
      action={
      <Button
        variant="outline"
        size="sm"
        loading={refreshing}
        onClick={() => void load(true)}>
        
          {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}{tt("Actualiser")}</Button>
      }>
      
      {mailbox.messages.length ?
      <ol className="divide-y divide-ink-150 overflow-hidden rounded-md border border-ink-200">
          {mailbox.messages.map((message, index) =>
        <MailboxRow
          key={`${message.date}-${message.candidat_id ?? "message"}-${index}`}
          message={message} />

        )}
        </ol> :

      <EmptyState
        icon={Inbox}
        title={tt("Aucun message")}
        description={tt("Aucun message n’a été renvoyé  pour cette campagne.")} />

      }
    </Panel>);

}

function MailboxRow({ message }: {message: MailboxMessage;}) {
  const received = message.sens === "recu";
  const contact = received ?
  message.expediteur || "Expéditeur non renseigné" :
  message.destinataire || "Destinataire non renseigné";

  return (
    <li className="flex gap-4 bg-white px-4 py-4">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
        received ? "bg-accent-50 text-accent-800" : "bg-emerald-50 text-emerald-700"}`
        }
        aria-label={received ? tt("Reçu") : tt("Envoyé")}>
        
        {received ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="truncate text-xs font-semibold text-ink-600">
            {received ? tt("De ") : tt("À ")}
            {contact}
          </p>
          <time className="shrink-0 text-xs text-ink-500">{formatDateTime(message.date)}</time>
        </div>
        <h3 className="mt-1 text-sm font-semibold text-ink-900">
          {message.sujet || tt("Sans sujet")}
        </h3>
        <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">
          {message.extrait || "—"}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className={received ? "tag-accent" : "tag-success"}>
            {received ? tt("Reçu") : tt("Envoyé")}
          </span>
          {message.ics &&
          <span className="tag">
              <CalendarDays className="h-3 w-3" />{tt("Invitation ICS")}</span>
          }
          {!!message.pieces_jointes &&
          <span className="tag">
              <Paperclip className="h-3 w-3" />
              {message.pieces_jointes}
            </span>
          }
          {message.trigger && <span className="tag">{message.trigger}</span>}
          {message.statut && <span className="tag">{message.statut}</span>}
          {message.candidat_id && <span className="tag">{message.candidat_id}</span>}
        </div>
      </div>
    </li>);

}