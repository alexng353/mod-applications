export const UserRole = {
  ADMIN: "admin",
  REVIEWER: "reviewer",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ApplicantStatus = {
  PENDING: "pending",
  VERIFIED: "verified",
  NEEDS_REVIEW: "needs_review",
  REJECTED: "rejected",
  WAITLISTED: "waitlisted",
  ACCEPTED: "accepted",
} as const;
export type ApplicantStatus =
  (typeof ApplicantStatus)[keyof typeof ApplicantStatus];

export const FORM_STEPS = {
  NAME_EMAIL: 1,
  VERIFY_OTP: 2,
  DISCORD_ACCOUNT: 3,
  ELIGIBILITY: 4,
  MODERATION_EXPERIENCE: 5,
  SCENARIO_RESPONSES: 6,
  AVAILABILITY: 7,
  COMMUNITY_STANDARDS: 8,
} as const;
