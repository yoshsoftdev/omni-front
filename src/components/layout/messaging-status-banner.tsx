"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { channelHealthService } from "@/features/channels/services/channel-health.service";
import { useInboxChannels } from "@/features/inbox/hooks/use-inbox-channels";
import { formatApiErrorMessage } from "@/services/api/errors";

const BUSINESS_SUPPORT_HOME = "https://business.facebook.com/business-support-home";
const WHATSAPP_MANAGER = "https://business.facebook.com/wa/manage/home/";

/** Tells every page that Meta is blocking or limiting a channel, so the cause is clearly Meta's. */
export function MessagingStatusBanner() {
  const { channels, refresh } = useInboxChannels();
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const affected = channels.filter(
    (channel) => channel.messaging_status === "blocked" || channel.messaging_status === "limited",
  );
  if (affected.length === 0) return null;

  async function recheck(channelId: string) {
    setCheckingId(channelId);
    setError(null);
    try {
      await channelHealthService.refreshMessagingStatus(channelId);
      await refresh();
    } catch (err) {
      setError(formatApiErrorMessage(err));
    } finally {
      setCheckingId(null);
    }
  }

  return (
    <div className="space-y-2 border-b px-4 py-3 md:px-6">
      {affected.map((channel) => {
        const blocked = channel.messaging_status === "blocked";
        return (
          <div
            key={channel.id}
            role="alert"
            className={
              blocked
                ? "flex flex-col gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive md:flex-row md:items-start"
                : "flex flex-col gap-2 rounded-md border border-warning-border bg-warning-muted p-3 text-sm text-warning-foreground md:flex-row md:items-start"
            }
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium">
                {blocked
                  ? `Meta has blocked WhatsApp "${channel.label}" from sending messages.`
                  : `Meta is limiting messages from WhatsApp "${channel.label}".`}
              </p>
              {channel.messaging_status_reason ? <p>{channel.messaging_status_reason}</p> : null}
              <p className="text-xs opacity-90">
                This is set by Meta, not by Omni Chan. Only the account owner can request a review from Meta.{" "}
                <a href={BUSINESS_SUPPORT_HOME} target="_blank" rel="noreferrer" className="underline">
                  Open Business Support Home
                </a>{" "}
                ·{" "}
                <a href={WHATSAPP_MANAGER} target="_blank" rel="noreferrer" className="underline">
                  WhatsApp Manager
                </a>
              </p>
              {error && checkingId === null ? <p className="text-xs">{error}</p> : null}
            </div>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              disabled={checkingId !== null}
              onClick={() => void recheck(channel.id)}
            >
              {checkingId === channel.id ? "Checking…" : "Re-check status"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
