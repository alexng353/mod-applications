import { describe, expect, test } from "bun:test";
import {
  APPLICATION_FORM_STEPS,
  canAdvanceFromStep,
  getStepProgress,
  type ModeratorApplicationDraft,
} from "./form-config";

describe("Discord moderator application form config", () => {
  test("defines a six-step moderator application flow", () => {
    expect(APPLICATION_FORM_STEPS.map((step) => step.label)).toEqual([
      "Discord Account",
      "Eligibility",
      "Moderation Experience",
      "Scenario Responses",
      "Course Schedule",
      "Community Standards",
    ]);
  });

  test("requires explicit age and contact details before advancing from eligibility", () => {
    const draft: ModeratorApplicationDraft = {
      ageConfirmed: true,
      contactDetails: "Signal: 604-555-1234",
      serverMemberDuration: "2 years",
    };

    expect(canAdvanceFromStep(4, draft)).toBe(true);
    expect(canAdvanceFromStep(4, { ...draft, contactDetails: "" })).toBe(false);
    expect(canAdvanceFromStep(4, { ...draft, ageConfirmed: false })).toBe(
      false,
    );
  });

  test("accepts either course schedule text or an uploaded image", () => {
    expect(canAdvanceFromStep(7, { availability: "CMPT 295 MWF 10:30" })).toBe(
      true,
    );
    expect(
      canAdvanceFromStep(7, {
        courseScheduleImage: "data:image/png;base64,abc",
      }),
    ).toBe(true);
    expect(canAdvanceFromStep(7, {})).toBe(false);
  });

  test("requires Discord account details before advancing from step three", () => {
    const draft: ModeratorApplicationDraft = {
      discordUsername: "csssmod",
      discordUserId: "123456789012345678",
    };

    expect(canAdvanceFromStep(3, draft)).toBe(true);
    expect(canAdvanceFromStep(3, { ...draft, discordUserId: "" })).toBe(false);
  });

  test("calculates visible progress over the application-only steps", () => {
    expect(getStepProgress(3)).toEqual({ current: 1, total: 6, percent: 17 });
    expect(getStepProgress(8)).toEqual({ current: 6, total: 6, percent: 100 });
  });
});
