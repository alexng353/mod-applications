import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const years = pgTable("years", {
  id: uuid("id").primaryKey().defaultRandom(),
  year: integer("year").notNull().unique(),
  eventName: text("event_name").notNull(),
  description: text("description").notNull().default(""),
  submissionDeadline: timestamp("submission_deadline", { withTimezone: true }),
  formSlug: text("form_slug"),
  tosText: text("tos_text").notNull(),
  emailDomainRestriction: text("email_domain_restriction"),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
