"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { channelSyncService, type ConversationSyncResult } from "@/features/channels/services/channel-sync.service";
import { templateService } from "@/features/broadcast/services/broadcast.service";
import { formatApiErrorMessage } from "@/services/api/errors";

type EmbeddedSignupSyncStepProps = {
  channelId: string;
  onSkip: () => void;
  onComplete: () => void;
};

export function EmbeddedSignupSyncStep({ channelId, onSkip, onComplete }: EmbeddedSignupSyncStepProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ConversationSyncResult | null>(null);

  async function handleSyncNow() {
    setLoading(true);
    setError(null);
    try {
      // Each part is independent: a contacts or templates hiccup must not cost the one-shot history import.
      const failures: string[] = [];
      await channelSyncService.syncContacts(channelId).catch((err) => failures.push(`Contacts: ${formatApiErrorMessage(err)}`));
      await templateService.sync(channelId).catch((err) => failures.push(`Templates: ${formatApiErrorMessage(err)}`));
      const result = await channelSyncService.syncConversations(channelId);
      setHistory(result);
      if (failures.length) setError(failures.join(" "));
      else if (result.status !== "failed") onComplete();
    } catch (err) {
      setError(formatApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const historyFailed = history?.status === "failed";

  return (
    <div className="space-y-4 rounded-lg border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold">Import your old chats?</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Omni-Chan can bring in your contacts, message templates and recent chats from the WhatsApp Business app.
        </p>
        <div className="mt-3 rounded-md border border-warning-border bg-warning-muted px-4 py-3 text-xs text-warning-foreground">
          <p className="font-medium">Meta allows importing old chats only once, within 24 hours of connecting.</p>
          <p className="mt-1">
            Do it now if you want your chat history. If you skip, you can still try from the channel page within 24
            hours. New messages always arrive, with or without this.
          </p>
        </div>
      </div>

      {history?.reason ? (
        <div
          className={
            historyFailed
              ? "rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive"
              : "rounded-md border bg-muted/30 px-4 py-2 text-sm"
          }
        >
          {history.reason}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {history ? (
          <Button onClick={onComplete}>Continue</Button>
        ) : (
          <Button onClick={() => void handleSyncNow()} disabled={loading}>
            {loading ? "Importing..." : "Import now"}
          </Button>
        )}
        {!history ? (
          <Button variant="outline" onClick={onSkip} disabled={loading}>
            Skip for now
          </Button>
        ) : null}
      </div>
    </div>
  );
}
