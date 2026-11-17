import { describe, expect, it } from "vitest";

import { describeUnfinishedSignup } from "./use-meta-embedded-signup";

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
