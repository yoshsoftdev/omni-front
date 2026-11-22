export type EmbeddedSignupStep =
  | "about"
  | "requirements"
  | "business"
  | "launch"
  | "waiting"
  | "connected"
  | "sync"
  | "payment"
  | "success";

export type EmbeddedSignupProgressState =
  | "initializing"
  | "waiting_user_action"
  | "verifying_assets"
  | "syncing"
  | "completed";

export type RequirementId = "wa_business_app" | "facebook_admin" | "same_business" | "keep_popup_open";

export type EmbeddedSignupRequirement = {
  id: RequirementId;
  label: string;
  description: string;
  ready: boolean;
};

export type EmbeddedSignupResult = {
  channel_id: string;
  phone_number: string;
  waba_id: string;
  business_id?: string;
  phone_number_id?: string;
  waba_name?: string;
  business_name?: string;
};

// Plain-language checklist: the four things that most often make the Meta window fail.
export const EMBEDDED_SIGNUP_REQUIREMENTS: Omit<EmbeddedSignupRequirement, "ready">[] = [
  {
    id: "wa_business_app",
    label: "My number is on the WhatsApp Business app, and I have the phone with me",
    description:
      "It must be the green WhatsApp Business app (not regular WhatsApp), updated to the latest version, and used for at least a few days. Meta will ask you to confirm on that phone.",
  },
  {
    id: "facebook_admin",
    label: "I can log in to the Facebook account that manages my business",
    description:
      "If your business already has a Meta business portfolio, use an admin account of it. If not, Meta will let you create one in the popup — that is fine.",
  },
  {
    id: "same_business",
    label: "I will pick the SAME business every time",
    description:
      "In the Meta window, choose your existing business and WhatsApp account instead of creating new ones. Creating extras leaves empty accounts behind in Meta.",
  },
  {
    id: "keep_popup_open",
    label: "I will keep the Meta popup open until it says it is done",
    description:
      "Closing it halfway means nothing gets connected. Allow popups for this site if your browser blocks them.",
  },
];

export const PROGRESS_STATE_LABELS: Record<EmbeddedSignupProgressState, string> = {
  initializing: "Preparing the Meta window...",
  waiting_user_action: "Follow the steps in the Meta window",
  verifying_assets: "Checking your WhatsApp number with Meta",
  syncing: "Saving your connection",
  completed: "Connected",
};
