export type ModeratorApplicationDraft = {
  discordUsername?: string | null;
  discordUserId?: string | null;
  ageConfirmed?: boolean | null;
  contactDetails?: string | null;
  serverMemberDuration?: string | null;
  moderationExperience?: string | null;
  conflictResponse?: string | null;
  ruleBreakingResponse?: string | null;
  availability?: string | null;
  courseScheduleImage?: string | null;
  timezone?: string | null;
  standardsAccepted?: boolean | null;
};

export const APPLICATION_FORM_STEPS = [
  { step: 3, label: "Discord Account" },
  { step: 4, label: "Eligibility" },
  { step: 5, label: "Moderation Experience" },
  { step: 6, label: "Scenario Responses" },
  { step: 7, label: "Course Schedule" },
  { step: 8, label: "Community Standards" },
] as const;

export const FIRST_APPLICATION_STEP = APPLICATION_FORM_STEPS[0].step;
export const FINAL_APPLICATION_STEP = 8;
export const TOTAL_FORM_STEPS = FINAL_APPLICATION_STEP;

export function getStepProgress(step: number) {
  const index = APPLICATION_FORM_STEPS.findIndex((item) => item.step === step);
  const current = index === -1 ? 1 : index + 1;
  const total = APPLICATION_FORM_STEPS.length;

  return {
    current,
    total,
    percent: Math.round((current / total) * 100),
  };
}

function hasText(value: string | null | undefined) {
  return Boolean(value?.trim());
}

export function canAdvanceFromStep(
  step: number,
  draft: ModeratorApplicationDraft,
) {
  switch (step) {
    case 3:
      return hasText(draft.discordUsername) && hasText(draft.discordUserId);
    case 4:
      return (
        Boolean(draft.ageConfirmed) &&
        hasText(draft.contactDetails) &&
        hasText(draft.serverMemberDuration)
      );
    case 5:
      return hasText(draft.moderationExperience);
    case 6:
      return (
        hasText(draft.conflictResponse) && hasText(draft.ruleBreakingResponse)
      );
    case 7:
      return hasText(draft.availability) || hasText(draft.courseScheduleImage);
    case 8:
      return Boolean(draft.standardsAccepted);
    default:
      return false;
  }
}
