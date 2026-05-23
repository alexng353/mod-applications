import { Elysia, t } from "elysia";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import { applicants, years } from "../../db/schema";
import { requireApplicant } from "../auth/guards";

const FINAL_APPLICATION_STEP = 8;

export const formModule = new Elysia({ prefix: "/form" })
  .use(requireApplicant)

  .get("/state", async ({ applicant }) => {
    const year = await db.query.years.findFirst({
      where: eq(years.id, applicant.yearId),
    });

    return {
      applicant,
      year: year
        ? {
            eventName: year.eventName,
            description: year.description,
            submissionDeadline: year.submissionDeadline?.toISOString() ?? null,
            tosText: year.tosText,
          }
        : null,
    };
  })

  .get("/settings", async ({ applicant }) => {
    const year = await db.query.years.findFirst({
      where: eq(years.id, applicant.yearId),
    });
    if (!year) return { error: "Application cycle not found" };

    return {
      eventName: year.eventName,
      description: year.description,
      submissionDeadline: year.submissionDeadline?.toISOString() ?? null,
      tosText: year.tosText,
    };
  })

  .patch(
    "/step/:stepNumber",
    async ({ params, body, applicant, status }) => {
      const stepNum = Number(params.stepNumber);
      if (
        !Number.isInteger(stepNum) ||
        stepNum < 3 ||
        stepNum > FINAL_APPLICATION_STEP
      ) {
        return status(400, "Invalid step number");
      }

      if (applicant.formCompleted) {
        return status(400, "Application has already been submitted");
      }

      const year = await db.query.years.findFirst({
        where: eq(years.id, applicant.yearId),
      });
      if (year?.submissionDeadline && new Date() > year.submissionDeadline) {
        return status(400, "Applications are closed for this cycle");
      }

      if (stepNum > applicant.currentStep) {
        return status(400, "Cannot skip ahead");
      }

      const update: Record<string, unknown> = { updatedAt: new Date() };

      switch (stepNum) {
        case 3:
          if (body.discordUsername)
            update.discordUsername = body.discordUsername.trim();
          if (body.discordUserId)
            update.discordUserId = body.discordUserId.trim();
          break;
        case 4:
          if (body.firstName) update.firstName = body.firstName.trim();
          if (body.lastName) update.lastName = body.lastName.trim();
          update.ageConfirmed = body.ageConfirmed ?? false;
          if (body.contactDetails) {
            update.contactDetails = body.contactDetails.trim();
          }
          if (body.serverMemberDuration) {
            update.serverMemberDuration = body.serverMemberDuration.trim();
          }
          break;
        case 5:
          if (body.moderationExperience) {
            update.moderationExperience = body.moderationExperience.trim();
          }
          break;
        case 6:
          if (body.conflictResponse)
            update.conflictResponse = body.conflictResponse.trim();
          if (body.ruleBreakingResponse) {
            update.ruleBreakingResponse = body.ruleBreakingResponse.trim();
          }
          break;
        case 7:
          update.availability = body.availability?.trim() || null;
          update.courseScheduleImage = body.courseScheduleImage || null;
          if (body.timezone) update.timezone = body.timezone.trim();
          break;
        case 8:
          update.standardsAccepted = body.standardsAccepted ?? false;
          if (body.standardsAccepted) {
            update.standardsAcceptedAt = new Date();
            update.formCompleted = true;
            update.status = "needs_review";
          }
          break;
      }

      if (
        stepNum === applicant.currentStep &&
        stepNum < FINAL_APPLICATION_STEP
      ) {
        update.currentStep = stepNum + 1;
      } else if (stepNum === FINAL_APPLICATION_STEP) {
        update.currentStep = FINAL_APPLICATION_STEP;
      }

      const [updated] = await db
        .update(applicants)
        .set(update)
        .where(eq(applicants.id, applicant.id))
        .returning();

      return updated;
    },
    {
      params: t.Object({ stepNumber: t.String() }),
      body: t.Object({
        discordUsername: t.Optional(t.String()),
        discordUserId: t.Optional(t.String()),
        firstName: t.Optional(t.String()),
        lastName: t.Optional(t.String()),
        ageConfirmed: t.Optional(t.Boolean()),
        contactDetails: t.Optional(t.String()),
        serverMemberDuration: t.Optional(t.String()),
        moderationExperience: t.Optional(t.String()),
        conflictResponse: t.Optional(t.String()),
        ruleBreakingResponse: t.Optional(t.String()),
        availability: t.Optional(t.String()),
        courseScheduleImage: t.Optional(t.String()),
        timezone: t.Optional(t.String()),
        standardsAccepted: t.Optional(t.Boolean()),
      }),
    },
  );
