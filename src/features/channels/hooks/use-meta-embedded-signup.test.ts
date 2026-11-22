import { describe, expect, it } from "vitest";

import { emptyBusinessProfile } from "@/features/channels/services/embedded-signup.service";

import { describeUnfinishedSignup, toMetaSetup } from "./use-meta-embedded-signup";

describe("describeUnfinishedSignup", () => {
  it("names the step where the Meta window was closed", () => {
    expect(describeUnfinishedSignup({ event: "CANCEL", currentStep: "PHONE_NUMBER_SETUP" })).toContain('"phone number setup"');
  });

  it("surfaces Meta's own error text", () => {
    expect(describeUnfinishedSignup({ event: "ERROR", errorMessage: "Number in use" })).toContain('"Number in use"');
  });

  it("explains an account created without a number", () => {
    expect(describeUnfinishedSignup({ wabaId: "w1" })).toContain("no phone number was added");
    expect(describeUnfinishedSignup({ event: "FINISH_ONLY_WABA" })).toContain("no phone number was added");
  });

  it("falls back to a generic retry hint", () => {
    expect(describeUnfinishedSignup({})).toContain("Start Setup");
  });
});

describe("toMetaSetup", () => {
  it("maps the profile to Meta's extras.setup.business and drops blanks", () => {
    const profile = emptyBusinessProfile();
    profile.name = "Toko Sandi";
    profile.website = "https://instagram.com/tokosandi";
    profile.phone = { code: "62", number: "81234567890" };
    profile.address.country = "ID";

    const business = toMetaSetup(profile).business as Record<string, unknown>;
    expect(business.name).toBe("Toko Sandi");
    expect(business.website).toBe("https://instagram.com/tokosandi");
    expect(business).not.toHaveProperty("email");
    expect(business.phone).toEqual({ code: 62, number: "81234567890" });
    expect(business.address).toEqual({ country: "ID" });
    expect(business.timezone).toMatch(/^UTC[+-]\d{2}:\d{2}$/);
  });

  it("sends an empty setup without a profile", () => {
    expect(toMetaSetup(undefined)).toEqual({});
  });
});
