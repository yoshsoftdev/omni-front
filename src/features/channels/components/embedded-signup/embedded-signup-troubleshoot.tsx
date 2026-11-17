"use client";

import type { ReactNode } from "react";
import { LifeBuoy } from "lucide-react";

const BUSINESS_SETTINGS_URL = "https://business.facebook.com/settings/whatsapp-business-accounts";

// Recovery guide for a signup that failed or left half-made accounts in the user's Meta business portfolio.
const FIXES: { problem: string; fix: ReactNode }[] = [
  {
    problem: "I closed the Meta window, or it showed an error",
    fix: 'Nothing was connected yet. Click "Start Setup" again and choose the same business and WhatsApp account you picked before — Meta reuses them, nothing is duplicated.',
  },
  {
    problem: "I picked the wrong business, or accidentally created a new one",
    fix: (
      <>
        Start again and pick the right business. Extra empty WhatsApp accounts left in Meta do no harm and cost
        nothing; to tidy up, open{" "}
        <a href={BUSINESS_SETTINGS_URL} target="_blank" rel="noopener noreferrer" className="underline">
          Meta Business settings → WhatsApp accounts
        </a>{" "}
        and remove the ones without a phone number.
      </>
    ),
  },
  {
    problem: "My number does not show up in the Meta window",
    fix: "Update the WhatsApp Business app on your phone and make sure the number is used in the WhatsApp Business app (not regular WhatsApp). Numbers that were just registered may need a few days before Meta accepts them.",
  },
  {
    problem: 'Meta says the number is "already connected" or "in use"',
    fix: "The number is linked to another provider or another Omni-Chan workspace. On the phone, open WhatsApp Business app → Settings → Account → Business Platform and disconnect the old provider, then start again here.",
  },
];

export function EmbeddedSignupTroubleshoot() {
  return (
    <div className="space-y-3 rounded-lg border bg-card p-5">
      <div className="flex items-center gap-2">
        <LifeBuoy className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Something went wrong? Here is how to fix it</h3>
      </div>
      <ul className="space-y-3 text-sm">
        {FIXES.map((item) => (
          <li key={item.problem}>
            <p className="font-medium">{item.problem}</p>
            <p className="mt-0.5 text-muted-foreground">{item.fix}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
