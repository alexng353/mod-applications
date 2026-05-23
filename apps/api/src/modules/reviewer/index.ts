import { Elysia, t } from "elysia";
import { and, eq } from "drizzle-orm";
import { db } from "../../db";
import { applicants, years } from "../../db/schema";
import { escapeHtml } from "../../lib/html";
import { sendEmail } from "../../lib/email";
import { requireStaff } from "../auth/guards";

const tApplicantStatus = t.Union([
  t.Literal("pending"),
  t.Literal("verified"),
  t.Literal("needs_review"),
  t.Literal("rejected"),
  t.Literal("waitlisted"),
  t.Literal("accepted"),
]);

function getStatusEmailContent(status: string, firstName: string | null) {
  const name = escapeHtml(firstName || "Applicant");
  switch (status) {
    case "accepted":
      return {
        subject: "Discord moderator application accepted",
        body: `<p>Hi ${name},</p><p>Congratulations! Your Discord moderator application has been accepted. Staff will follow up with next steps.</p><p>Best regards,<br/>Discord Mod Applications Team</p>`,
      };
    case "waitlisted":
      return {
        subject: "Discord moderator application waitlist update",
        body: `<p>Hi ${name},</p><p>Thank you for applying. You've been placed on the moderator waitlist, and we'll notify you if a spot opens.</p><p>Best regards,<br/>Discord Mod Applications Team</p>`,
      };
    case "rejected":
      return {
        subject: "Discord moderator application update",
        body: `<p>Hi ${name},</p><p>Thank you for applying. After reviewing your application, we're unable to offer you a moderator spot at this time.</p><p>Best regards,<br/>Discord Mod Applications Team</p>`,
      };
    default:
      return { subject: "", body: "" };
  }
}

export const reviewerModule = new Elysia({ prefix: "/reviewer" })
  .use(requireStaff)

  .get(
    "/submissions",
    async ({ query }) => {
      const activeYear = await db.query.years.findFirst({
        where: eq(years.isActive, true),
      });
      if (!activeYear) return [];

      const conditions = [eq(applicants.yearId, activeYear.id)];
      if (query.status) conditions.push(eq(applicants.status, query.status));

      return db.query.applicants.findMany({
        where: and(...conditions),
        orderBy: (a, { desc }) => desc(a.createdAt),
      });
    },
    {
      query: t.Object({ status: t.Optional(tApplicantStatus) }),
    },
  )

  .get(
    "/submissions/:id",
    async ({ params, status }) => {
      const applicant = await db.query.applicants.findFirst({
        where: eq(applicants.id, params.id),
      });
      if (!applicant) return status(404, "Submission not found");
      return applicant;
    },
    { params: t.Object({ id: t.String() }) },
  )

  .patch(
    "/submissions/:id",
    async ({ params, body, user, status }) => {
      const applicant = await db.query.applicants.findFirst({
        where: eq(applicants.id, params.id),
      });
      if (!applicant) return status(404, "Submission not found");

      const [updated] = await db
        .update(applicants)
        .set({
          status: body.status ?? applicant.status,
          reviewNote: body.reviewNote,
          reviewedById: user.id,
          updatedAt: new Date(),
        })
        .where(eq(applicants.id, params.id))
        .returning();

      if (
        body.status &&
        updated?.email &&
        ["accepted", "waitlisted", "rejected"].includes(body.status)
      ) {
        const emailContent = getStatusEmailContent(
          body.status,
          updated.firstName,
        );
        sendEmail(updated.email, emailContent.subject, emailContent.body).catch(
          (err) =>
            console.error("[REVIEWER] Failed to send status email:", err),
        );
      }

      return updated;
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        status: t.Optional(tApplicantStatus),
        reviewNote: t.Optional(t.Nullable(t.String())),
      }),
    },
  );
