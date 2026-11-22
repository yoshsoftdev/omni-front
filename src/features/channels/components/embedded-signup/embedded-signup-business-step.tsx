"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type BusinessProfile,
  embeddedSignupService,
  emptyBusinessProfile,
} from "@/features/channels/services/embedded-signup.service";
import { formatApiErrorMessage } from "@/services/api/errors";

type EmbeddedSignupBusinessStepProps = {
  /** Used when nothing is saved yet. */
  defaults: { name?: string; email?: string };
  onBack: () => void;
  onSaved: (profile: BusinessProfile) => void;
};

export function EmbeddedSignupBusinessStep({ defaults, onBack, onSaved }: EmbeddedSignupBusinessStepProps) {
  const [profile, setProfile] = useState<BusinessProfile>(emptyBusinessProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    embeddedSignupService
      .getBusinessProfile()
      .then((saved) =>
        setProfile({
          ...saved,
          name: saved.name || defaults.name || "",
          email: saved.email || defaults.email || "",
          phone: { ...saved.phone, code: saved.phone.code || "62" },
          address: { ...saved.address, country: saved.address.country || "ID" },
        }),
      )
      .catch((err) => setError(formatApiErrorMessage(err)))
      .finally(() => setLoading(false));
    // Load once; defaults only seed an empty form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function set<K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) {
    setProfile((p) => ({ ...p, [key]: value }));
  }
  const setAddress = (key: keyof BusinessProfile["address"], value: string) =>
    set("address", { ...profile.address, [key]: value });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onSaved(await embeddedSignupService.saveBusinessProfile(profile));
    } catch (err) {
      setError(formatApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border bg-card p-6">
      <div>
        <h2 className="text-lg font-semibold">Business details</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Fill this once. We put it into the Meta window for you, so you don&apos;t type it twice. Meta uses it when
          you create a new business there; if you pick a business you already have, Meta keeps that business&apos;s
          details.
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="biz-name" label="Business name" hint="Max 75 characters.">
          <Input id="biz-name" maxLength={75} value={profile.name} onChange={(e) => set("name", e.target.value)} disabled={loading} />
        </Field>
        <Field id="biz-email" label="Business email">
          <Input id="biz-email" type="email" value={profile.email} onChange={(e) => set("email", e.target.value)} disabled={loading} />
        </Field>
        <Field id="biz-website" label="Website or profile page" hint="No website? Use your Instagram, Facebook or marketplace store link.">
          <Input
            id="biz-website"
            placeholder="https://instagram.com/yourshop"
            value={profile.website}
            onChange={(e) => set("website", e.target.value)}
            disabled={loading}
          />
        </Field>
        <Field id="biz-phone" label="Business phone">
          <div className="flex gap-2">
            <Input
              aria-label="Country calling code"
              className="w-20"
              inputMode="numeric"
              value={profile.phone.code}
              onChange={(e) => set("phone", { ...profile.phone, code: e.target.value })}
              disabled={loading}
            />
            <Input
              id="biz-phone"
              inputMode="tel"
              placeholder="81234567890"
              value={profile.phone.number}
              onChange={(e) => set("phone", { ...profile.phone, number: e.target.value })}
              disabled={loading}
            />
          </div>
        </Field>
        <Field id="biz-street" label="Street address">
          <Input id="biz-street" value={profile.address.streetAddress1} onChange={(e) => setAddress("streetAddress1", e.target.value)} disabled={loading} />
        </Field>
        <Field id="biz-city" label="City">
          <Input id="biz-city" value={profile.address.city} onChange={(e) => setAddress("city", e.target.value)} disabled={loading} />
        </Field>
        <Field id="biz-state" label="Province">
          <Input id="biz-state" value={profile.address.state} onChange={(e) => setAddress("state", e.target.value)} disabled={loading} />
        </Field>
        <Field id="biz-zip" label="Postal code">
          <Input id="biz-zip" value={profile.address.zipPostal} onChange={(e) => setAddress("zipPostal", e.target.value)} disabled={loading} />
        </Field>
        <Field id="biz-country" label="Country" hint="2-letter code, e.g. ID.">
          <Input
            id="biz-country"
            maxLength={2}
            value={profile.address.country}
            onChange={(e) => setAddress("country", e.target.value.toUpperCase())}
            disabled={loading}
          />
        </Field>
      </div>

      <div className="flex justify-between">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="submit" disabled={loading || saving}>
          {saving ? "Saving…" : "Save and continue"} <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
