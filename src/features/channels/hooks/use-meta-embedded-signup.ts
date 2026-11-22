"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { BusinessProfile } from "@/features/channels/services/embedded-signup.service";
import { metaEmbeddedService, type MetaEmbeddedConfig } from "@/features/devices/services/meta-embedded.service";
import { formatApiErrorMessage } from "@/services/api/errors";

export type MetaEmbeddedLaunchResult = {
  code: string;
  wabaId: string;
  phoneNumberId?: string;
  businessId?: string;
};

type FacebookLoginResponse = {
  authResponse?: {
    code?: string;
  };
};

type FacebookSDK = {
  init: (params: Record<string, unknown>) => void;
  login: (callback: (response: FacebookLoginResponse) => void, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    FB?: FacebookSDK;
    fbAsyncInit?: () => void;
  }
}

function loadFacebookSDK(appId: string, apiVersion: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.FB) {
      resolve();
      return;
    }

    window.fbAsyncInit = () => {
      window.FB?.init({
        appId,
        autoLogAppEvents: true,
        xfbml: true,
        version: apiVersion,
      });
      resolve();
    };

    const existing = document.getElementById("facebook-jssdk");
    if (existing && window.FB) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.id = "facebook-jssdk";
    script.async = true;
    script.defer = true;
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.onerror = () => reject(new Error("Failed to load Facebook SDK"));
    document.body.appendChild(script);
  });
}

type SignupSession = {
  wabaId?: string;
  phoneNumberId?: string;
  businessId?: string;
  event?: string;
  currentStep?: string;
  errorMessage?: string;
};

/** Plain-language reason why the Meta window ended without a usable connection. */
export function describeUnfinishedSignup(session: SignupSession): string {
  const step = session.currentStep?.toLowerCase().replace(/_/g, " ");
  if (session.event === "ERROR") {
    return `Meta showed an error${session.errorMessage ? `: "${session.errorMessage}"` : ""}. Nothing was connected. Click "Start Setup" to try again.`;
  }
  if (session.event === "CANCEL") {
    return `The Meta window was closed before setup finished${step ? ` (at "${step}")` : ""}. Nothing was connected. Click "Start Setup" and pick the same business again — anything you already created in Meta is reused.`;
  }
  if (session.event === "FINISH_ONLY_WABA" || (session.wabaId && !session.phoneNumberId)) {
    return 'Your WhatsApp Business account was created, but no phone number was added. Click "Start Setup", choose the same business and account, then add your WhatsApp Business app number.';
  }
  return 'The Meta window was closed before setup finished. Nothing was connected. Click "Start Setup" to try again.';
}

// shortcut: timezone comes from the browser, not the team setting; switch if teams sign up from abroad.
function browserUtcOffset(): string {
  const minutes = -new Date().getTimezoneOffset();
  const sign = minutes >= 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/** Maps our profile to Meta's extras.setup.business, leaving out blanks so the customer fills them in Meta. */
export function toMetaSetup(profile?: BusinessProfile): Record<string, unknown> {
  if (!profile) return {};
  const pick = (o: Record<string, string>) =>
    Object.fromEntries(Object.entries(o).filter(([, v]) => v.trim() !== ""));
  const business: Record<string, unknown> = {
    ...pick({ name: profile.name, email: profile.email, website: profile.website }),
    timezone: browserUtcOffset(),
  };
  const address = pick(profile.address);
  if (Object.keys(address).length > 0) business.address = address;
  if (profile.phone.code && profile.phone.number) {
    business.phone = { code: Number(profile.phone.code), number: profile.phone.number };
  }
  return { business };
}

export function useMetaEmbeddedSignup() {
  const [config, setConfig] = useState<MetaEmbeddedConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<SignupSession>({});

  useEffect(() => {
    metaEmbeddedService
      .getConfig()
      .then(setConfig)
      .catch((err) => setError(formatApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== "https://www.facebook.com" && event.origin !== "https://web.facebook.com") {
        return;
      }
      try {
        const data = JSON.parse(event.data as string) as {
          type?: string;
          event?: string;
          data?: {
            waba_id?: string;
            phone_number_id?: string;
            business_id?: string;
            current_step?: string;
            error_message?: string;
          };
        };
        if (data.type !== "WA_EMBEDDED_SIGNUP") {
          return;
        }
        if (data.event) sessionRef.current.event = data.event;
        if (data.data?.current_step) sessionRef.current.currentStep = data.data.current_step;
        if (data.data?.error_message) sessionRef.current.errorMessage = data.data.error_message;
        if (data.data?.waba_id) {
          sessionRef.current.wabaId = data.data.waba_id;
        }
        if (data.data?.phone_number_id) {
          sessionRef.current.phoneNumberId = data.data.phone_number_id;
        }
        if (data.data?.business_id) {
          sessionRef.current.businessId = data.data.business_id;
        }
      } catch {
        // ignore non-JSON messages
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const launch = useCallback(async (profile?: BusinessProfile): Promise<MetaEmbeddedLaunchResult> => {
    if (!config?.enabled) {
      throw new Error("Meta Embedded Signup is not configured. Set META_APP_ID and META_EMBEDDED_CONFIG_ID.");
    }

    setLaunching(true);
    setError(null);
    sessionRef.current = {};

    try {
      await loadFacebookSDK(config.app_id, config.api_version);

      const code = await new Promise<string>((resolve, reject) => {
        if (!window.FB) {
          reject(new Error("Facebook SDK is not available"));
          return;
        }

        window.FB.login(
          (response) => {
            const authCode = response.authResponse?.code;
            if (!authCode) {
              reject(new Error(describeUnfinishedSignup(sessionRef.current)));
              return;
            }
            resolve(authCode);
          },
          {
            config_id: config.config_id,
            response_type: "code",
            override_default_response_type: true,
            extras: {
              setup: toMetaSetup(profile),
              featureType: "whatsapp_business_app_onboarding",
              sessionInfoVersion: "3",
            },
          },
        );
      });

      // Meta's postMessage with the account IDs can land just after the login callback.
      for (let i = 0; i < 30 && !sessionRef.current.phoneNumberId && !sessionRef.current.event; i++) {
        await new Promise((r) => setTimeout(r, 100));
      }
      const wabaId = sessionRef.current.wabaId;
      if (!wabaId || !sessionRef.current.phoneNumberId) {
        throw new Error(describeUnfinishedSignup(sessionRef.current));
      }

      return {
        code,
        wabaId,
        phoneNumberId: sessionRef.current.phoneNumberId,
        businessId: sessionRef.current.businessId,
      };
    } catch (err) {
      const message = formatApiErrorMessage(err);
      setError(message);
      throw err;
    } finally {
      setLaunching(false);
    }
  }, [config]);

  return {
    config,
    loading,
    launching,
    error,
    launch,
    enabled: Boolean(config?.enabled),
  };
}
