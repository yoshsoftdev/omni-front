"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Building2, MessageSquare, Phone, Shield } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmbeddedSignupBusinessStep } from "@/features/channels/components/embedded-signup/embedded-signup-business-step";
import { EmbeddedSignupConnectedSummary } from "@/features/channels/components/embedded-signup/embedded-signup-connected-summary";
import { EmbeddedSignupLaunchCard } from "@/features/channels/components/embedded-signup/embedded-signup-launch-card";
import { EmbeddedSignupLayout } from "@/features/channels/components/embedded-signup/embedded-signup-layout";
import { EmbeddedSignupPaymentStep } from "@/features/channels/components/embedded-signup/embedded-signup-payment-step";
import { EmbeddedSignupSyncStep } from "@/features/channels/components/embedded-signup/embedded-signup-sync-step";
import { EmbeddedSignupProgress } from "@/features/channels/components/embedded-signup/embedded-signup-progress";
import { EmbeddedSignupSuccess } from "@/features/channels/components/embedded-signup/embedded-signup-success";
import { EmbeddedSignupTroubleshoot } from "@/features/channels/components/embedded-signup/embedded-signup-troubleshoot";
import { useMetaEmbeddedSignup } from "@/features/channels/hooks/use-meta-embedded-signup";
import { channelPaymentService } from "@/features/channels/services/channel-payment.service";
import { type BusinessProfile, embeddedSignupService } from "@/features/channels/services/embedded-signup.service";
import {
  allRequirementsReady,
  useEmbeddedSignupStore,
} from "@/features/channels/store/embedded-signup-store";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { formatApiErrorMessage } from "@/services/api/errors";

const STEP_LABELS = {
  about: "How it works",
  requirements: "Before you start",
  business: "Business details",
  launch: "Connect with Meta",
  waiting: "Connecting",
  connected: "Connected",
  sync: "Import old chats",
  payment: "Payment",
  success: "Done",
} as const;

export function EmbeddedSignupWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const teamId = useAuthStore((state) => state.team?.id);
  const teamName = useAuthStore((state) => state.team?.name);
  const userEmail = useAuthStore((state) => state.user?.email);
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile | undefined>();
  const { error: sdkError, launch, launching, enabled, loading: sdkLoading } = useMetaEmbeddedSignup();

  const {
    step,
    returnTo,
    requirements,
    progressState,
    result,
    setStep,
    setChannelId,
    setReturnTo,
    toggleRequirement,
    setProgressState,
    setResult,
    bindTeam,
    reset,
  } = useEmbeddedSignupStore();

  const [error, setError] = useState<string | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  useEffect(() => {
    const store = useEmbeddedSignupStore.getState();
    if (!teamId) {
      store.reset();
      return;
    }
    if (store.ownerTeamId !== teamId) {
      store.reset();
    }
    store.bindTeam(teamId);

    const paramReturnTo = searchParams.get("returnTo");
    if (paramReturnTo) setReturnTo(paramReturnTo);
  }, [teamId, searchParams, setReturnTo]);

  const requirementsReady = allRequirementsReady(requirements);

  async function handleStartSetup() {
    if (!enabled) {
      setError("Meta Embedded Signup is not configured on this environment.");
      return;
    }
    if (!teamId) {
      setError("You must be signed in to connect WhatsApp.");
      return;
    }

    bindTeam(teamId);
    setChannelId(null);
    setError(null);
    setStep("waiting");
    setProgressState("initializing");

    try {
      const session = await embeddedSignupService.startDraft();
      setProgressState("waiting_user_action");
      // After a reload the form step was skipped; fall back to the saved profile.
      const profile = businessProfile ?? (await embeddedSignupService.getBusinessProfile().catch(() => undefined));
      const launchResult = await launch(profile);

      setProgressState("verifying_assets");
      const completed = await embeddedSignupService.completeDraft(session.session_id, {
        code: launchResult.code,
        oauth_state: session.oauth_state,
        business_id: launchResult.businessId,
        waba_id: launchResult.wabaId,
        phone_number_id: launchResult.phoneNumberId!,
      });

      setChannelId(completed.channel_id);
      setResult({
        channel_id: completed.channel_id,
        phone_number: completed.phone_number ?? "",
        waba_id: completed.waba_id ?? launchResult.wabaId,
        business_id: completed.business_id ?? launchResult.businessId,
        phone_number_id: completed.phone_number_id ?? launchResult.phoneNumberId,
      });
      setProgressState("completed");
      setStep("connected");
    } catch (err) {
      setChannelId(null);
      setProgressState("initializing");
      setStep("launch");
      setError(formatApiErrorMessage(err));
    }
  }

  async function handleAddPayment() {
    if (!result?.channel_id) return;
    setPaymentLoading(true);
    setError(null);
    try {
      const url = await channelPaymentService.createPaymentLink(result.channel_id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(formatApiErrorMessage(err));
    } finally {
      setPaymentLoading(false);
    }
  }

  function goNext() {
    if (step === "about") setStep("requirements");
    else if (step === "requirements" && requirementsReady) setStep("business");
  }

  function goBack() {
    if (step === "requirements") setStep("about");
    else if (step === "business") setStep("requirements");
    else if (step === "launch") setStep("business");
  }

  const displayError = error ?? sdkError;

  return (
    <EmbeddedSignupLayout
      title={STEP_LABELS[step]}
      description="Connect the WhatsApp Business app number you already use. You keep using the app on your phone."
      returnHref={returnTo}
    >
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {(["about", "requirements", "business", "launch", "waiting", "connected", "sync", "payment", "success"] as const).map(
          (item, index) => (
            <span
              key={item}
              className={cn(
                "rounded-full px-2 py-0.5",
                step === item ? "bg-primary/10 font-medium text-primary" : "",
              )}
            >
              {index + 1}. {STEP_LABELS[item]}
            </span>
          ),
        )}
      </div>

      {displayError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {displayError}
        </div>
      ) : null}

      {step === "about" ? (
        <div className="space-y-5 rounded-lg border bg-card p-6">
          <div>
            <h2 className="text-lg font-semibold">What will happen?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              A Meta (Facebook) window opens. You log in, pick your business, and confirm your WhatsApp Business
              app number on your phone. It takes about 5 minutes. Afterwards, chats show up both on your phone and
              in Omni-Chan — you can keep replying from either.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <InfoCard
              icon={Building2}
              title="1. Pick your business"
              text="Choose the business you already have in Meta. No business yet? Meta lets you create one."
            />
            <InfoCard
              icon={Phone}
              title="2. Confirm your number"
              text="Pick the number you use on the WhatsApp Business app and confirm it on your phone."
            />
            <InfoCard
              icon={MessageSquare}
              title="3. Import old chats (optional)"
              text="Right after connecting, you can bring in your recent chats. Meta allows this only once."
            />
            <InfoCard
              icon={Shield}
              title="Safe access"
              text="Omni-Chan can only send and read WhatsApp messages for this number. You can disconnect anytime."
            />
          </div>

          <div className="flex justify-end">
            <Button onClick={goNext}>
              Continue <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {step === "requirements" ? (
        <div className="space-y-5 rounded-lg border bg-card p-6">
          <div>
            <h2 className="text-lg font-semibold">Before you start</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Tick each item. These are the reasons the Meta window most often fails.
            </p>
          </div>

          <ul className="space-y-2">
            {requirements.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleRequirement(item.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors",
                    item.ready
                      ? "border-success-border bg-success-muted"
                      : "hover:border-primary/30",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 rounded-full px-2 py-0.5 text-xs font-semibold uppercase",
                      item.ready
                        ? "bg-success-muted text-success-foreground"
                        : "bg-warning-muted text-warning-foreground",
                    )}
                  >
                    {item.ready ? "OK" : "Tick"}
                  </span>
                  <div>
                    <p className="font-medium">{item.label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          <div className="flex justify-between">
            <Button variant="outline" onClick={goBack}>
              Back
            </Button>
            <Button onClick={goNext} disabled={!requirementsReady}>
              Continue <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {step === "business" ? (
        <EmbeddedSignupBusinessStep
          defaults={{ name: teamName, email: userEmail }}
          onBack={goBack}
          onSaved={(profile) => {
            setBusinessProfile(profile);
            setStep("launch");
          }}
        />
      ) : null}

      {step === "launch" ? (
        <div className="space-y-4">
          <EmbeddedSignupLaunchCard
            onStart={() => void handleStartSetup()}
            disabled={sdkLoading || launching || !enabled}
          />
          {displayError ? <EmbeddedSignupTroubleshoot /> : null}
          <div className="flex justify-start">
            <Button variant="outline" onClick={goBack}>
              Back
            </Button>
          </div>
        </div>
      ) : null}

      {step === "waiting" ? (
        <EmbeddedSignupProgress state={progressState} error={displayError} />
      ) : null}

      {step === "connected" && result ? (
        <EmbeddedSignupConnectedSummary result={result} onContinue={() => setStep("sync")} />
      ) : null}

      {step === "sync" && result ? (
        <EmbeddedSignupSyncStep
          channelId={result.channel_id}
          onSkip={() => setStep("payment")}
          onComplete={() => setStep("payment")}
        />
      ) : null}

      {step === "payment" && result ? (
        <div className="space-y-4">
          <EmbeddedSignupPaymentStep
            loading={paymentLoading}
            onAddPayment={() => void handleAddPayment()}
            onSkip={() => setStep("success")}
          />
        </div>
      ) : null}

      {step === "success" && result ? (
        <div className="space-y-4">
          <EmbeddedSignupSuccess result={result} />
          <Button variant="outline" onClick={() => router.push(returnTo)}>
            Return to {returnTo === "/onboarding" ? "Onboarding" : "Channels"}
          </Button>
        </div>
      ) : null}
    </EmbeddedSignupLayout>
  );
}

function InfoCard({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Building2;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-md border bg-muted/20 p-4">
      <Icon className="h-4 w-4 text-primary" />
      <p className="mt-2 text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{text}</p>
    </div>
  );
}
