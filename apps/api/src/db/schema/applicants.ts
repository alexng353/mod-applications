import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { years } from "./years";
import { users } from "./users";

export const applicants = pgTable(
  "applicants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    yearId: uuid("year_id")
      .notNull()
      .references(() => years.id),
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    firstName: text("first_name"),
    lastName: text("last_name"),

    discordUsername: text("discord_username"),
    discordUserId: text("discord_user_id"),
    ageConfirmed: boolean("age_confirmed").notNull().default(false),
    contactDetails: text("contact_details"),
    serverMemberDuration: text("server_member_duration"),
    moderationExperience: text("moderation_experience"),
    conflictResponse: text("conflict_response"),
    ruleBreakingResponse: text("rule_breaking_response"),
    availability: text("availability"),
    courseScheduleImage: text("course_schedule_image"),
    timezone: text("timezone"),
    standardsAccepted: boolean("standards_accepted").notNull().default(false),
    standardsAcceptedAt: timestamp("standards_accepted_at", {
      withTimezone: true,
    }),

    confirmationNumber: text("confirmation_number").unique(),
    currentStep: integer("current_step").notNull().default(1),
    formCompleted: boolean("form_completed").notNull().default(false),

    status: text("status", {
      enum: [
        "pending",
        "verified",
        "needs_review",
        "rejected",
        "waitlisted",
        "accepted",
      ],
    })
      .notNull()
      .default("pending"),
    reviewedById: uuid("reviewed_by_id").references(() => users.id),
    reviewNote: text("review_note"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("applicants_year_email").on(t.yearId, t.email)],
);
