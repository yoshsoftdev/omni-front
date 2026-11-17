"use client";

import { CheckCircle2, Clock, Shield, Smartphone, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";

type EmbeddedSignupLaunchCardProps = {
  onStart: () => void;
  disabled?: boolean;
};

export function EmbeddedSignupLaunchCard({ onStart, disabled }: EmbeddedSignupLaunchCardProps) {
  return (
    <div className="space-y-5 rounded-lg border bg-card p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Smartphone className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Connect with Meta</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Click the button below. A Meta window opens — follow it until it says it is done.
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Benefit icon={Zap} title="Log in" text="Use the Facebook account that manages your business." />
        <Benefit icon={Shield} title="Pick the same business" text="Choose your existing business and WhatsApp account, not a new one." />
        <Benefit icon={Clock} title="Confirm on your phone" text="Open WhatsApp Business app when Meta asks and approve the link." />
      </div>

      <div className="rounded-md border border-warning-border bg-warning-muted px-4 py-3 text-sm text-warning-foreground">
        <p className="font-medium">Do not close the Meta window halfway</p>
        <p className="mt-1 text-xs">
          If it closes early, nothing is connected and you can simply start again with the same business. If
          your browser blocks the popup, allow popups for this site.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <p className="text-sm text-muted-foreground">Estimated time: ~5 minutes</p>
        <Button onClick={onStart} disabled={disabled}>
          Start Setup
        </Button>
      </div>
    </div>
  );
}

function Benefit({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Zap;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-md border bg-muted/20 p-3">
      <Icon className="h-4 w-4 text-primary" />
      <p className="mt-2 text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{text}</p>
    </div>
  );
}
