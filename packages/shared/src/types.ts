import type { ApplicantStatus, UserRole } from "./enums";

export interface Year {
  id: string;
  year: number;
  eventName: string;
  description: string;
  tosText: string;
  emailDomainRestriction: string | null;
  isActive: boolean;
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface Applicant {
  id: string;
  yearId: string;
  email: string;
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  discordUsername: string | null;
  discordUserId: string | null;
  ageConfirmed: boolean;
  contactDetails: string | null;
  serverMemberDuration: string | null;
  moderationExperience: string | null;
  conflictResponse: string | null;
  ruleBreakingResponse: string | null;
  availability: string | null;
  courseScheduleImage: string | null;
  timezone: string | null;
  standardsAccepted: boolean;
  standardsAcceptedAt: string | null;
  confirmationNumber: string | null;
  currentStep: number;
  formCompleted: boolean;
  status: ApplicantStatus;
  reviewedById: string | null;
  reviewNote: string | null;
}
