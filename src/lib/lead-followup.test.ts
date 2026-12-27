import { describe, expect, it } from "vitest";
import { canUseSalesFollowUpAdvisor, leadFollowUpInputSchema } from "./lead-followup";

describe("sales follow-up advisor access", () => {
  it("allows managers and workspace admins, but not standard sales or customer roles", () => {
    expect(canUseSalesFollowUpAdvisor(["sales_support_manager"])).toBe(true);
    expect(canUseSalesFollowUpAdvisor(["super_admin"])).toBe(true);
    expect(canUseSalesFollowUpAdvisor(["sales"])).toBe(false);
    expect(canUseSalesFollowUpAdvisor(["customer"])).toBe(false);
    expect(canUseSalesFollowUpAdvisor([])).toBe(false);
  });
});

describe("lead follow-up input", () => {
  it("accepts real lead details while treating optional context as unknown", () => {
    expect(
      leadFollowUpInputSchema.safeParse({
        contactName: "Jordan Lee",
        company: "Northwind Systems",
        stage: "qualified",
        source: "referral",
        dealValue: null,
        daysSinceLastContact: null,
        lastInteraction: "Asked for implementation details.",
        objective: "Confirm evaluation timeline.",
      }).success,
    ).toBe(true);
  });

  it("rejects blank contacts and out-of-range values before an AI request", () => {
    const result = leadFollowUpInputSchema.safeParse({
      contactName: " ",
      company: "Northwind Systems",
      stage: "qualified",
      source: "referral",
      dealValue: 1_000_000_001,
      daysSinceLastContact: -1,
      lastInteraction: "",
      objective: "",
    });

    expect(result.success).toBe(false);
  });
});