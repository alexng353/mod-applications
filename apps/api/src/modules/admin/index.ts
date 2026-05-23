import { Elysia, t } from "elysia";
import { db } from "../../db";
import { applicants, users, inviteLinks } from "../../db/schema";
import { eq, and } from "drizzle-orm";
import { requireAdmin } from "../auth/guards";
import { randomBytes } from "crypto";
import { sendEmail } from "../../lib/email";
import { escapeHtml } from "../../lib/html";

const tApplicantStatus = t.Union([
  t.Literal("pending"),
  t.Literal("verified"),
  t.Literal("needs_review"),
  t.Literal("rejected"),
  t.Literal("waitlisted"),
  t.Literal("accepted"),
]);

const tUserRole = t.Union([t.Literal("admin"), t.Literal("reviewer")]);

function getStatusEmailContent(status: string, firstName: string | null) {
  const name = escapeHtml(firstName || "Applicant");
  switch (status) {
    case "accepted":
      return {
        subject: "You've been accepted!",
        body: `<p>Hi ${name},</p><p>Congratulations! Your Discord moderator application has been accepted. Staff will follow up with next steps.</p><p>Best regards,<br/>Discord Mod Applications Team</p>`,
      };
    case "waitlisted":
      return {
        subject: "Waitlist Update",
        body: `<p>Hi ${name},</p><p>Thank you for your application to Discord Mod Applications. You've been placed on our waitlist. We'll notify you if a spot becomes available.</p><p>Best regards,<br/>Discord Mod Applications Team</p>`,
      };
    case "rejected":
      return {
        subject: "Application Update",
        body: `<p>Hi ${name},</p><p>Thank you for your interest in Discord Mod Applications. After reviewing your application, we're unable to offer you a spot at this time.</p><p>Best regards,<br/>Discord Mod Applications Team</p>`,
      };
    default:
      return { subject: "", body: "" };
  }
}

export const adminModule = new Elysia({ prefix: "/admin" })
  .use(requireAdmin)

  // List all submissions, optionally filtered by cycle and status.
  .get(
    "/submissions",
    async ({ query }) => {
      const conditions = [];
      if (query.yearId) conditions.push(eq(applicants.yearId, query.yearId));
      if (query.status) conditions.push(eq(applicants.status, query.status));

      return db.query.applicants.findMany({
        where: conditions.length > 0 ? and(...conditions) : undefined,
        orderBy: (a, { desc }) => desc(a.createdAt),
      });
    },
    {
      query: t.Object({
        yearId: t.Optional(t.String()),
        status: t.Optional(tApplicantStatus),
      }),
    },
  )

  // Get single submission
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

  // Update submission status
  .patch(
    "/submissions/:id/status",
    async ({ params, body, user }) => {
      const [updated] = await db
        .update(applicants)
        .set({
          status: body.status,
          reviewedById: user.id,
          reviewNote: body.reviewNote,
          updatedAt: new Date(),
        })
        .where(eq(applicants.id, params.id))
        .returning();

      if (
        updated?.email &&
        ["accepted", "waitlisted", "rejected"].includes(body.status)
      ) {
        const emailContent = getStatusEmailContent(
          body.status,
          updated.firstName,
        );
        sendEmail(updated.email, emailContent.subject, emailContent.body).catch(
          (err) => console.error("[ADMIN] Failed to send status email:", err),
        );
      }

      return updated;
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        status: tApplicantStatus,
        reviewNote: t.Optional(t.Nullable(t.String())),
      }),
    },
  )

  // List staff users
  .get("/users", async () => {
    const allUsers = await db.query.users.findMany({
      orderBy: (u, { asc }) => asc(u.name),
    });
    return allUsers.map(({ passwordHash, ...u }) => u);
  })

  // Change user password
  // - Changing your own password requires currentPassword
  // - Changing another user's password does not (admin privilege)
  .patch(
    "/users/:id/password",
    async ({ params, body, user, status }) => {
      const target = await db.query.users.findFirst({
        where: eq(users.id, params.id),
      });
      if (!target) return status(404, "User not found");

      // If changing own password, verify current password
      if (params.id === user.id) {
        if (!body.currentPassword) {
          return status(
            400,
            "Current password is required when changing your own password",
          );
        }
        const valid = await Bun.password.verify(
          body.currentPassword,
          target.passwordHash,
        );
        if (!valid) return status(403, "Current password is incorrect");
      }

      const passwordHash = await Bun.password.hash(body.newPassword);
      await db
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, params.id));

      if (params.id !== user.id) {
        console.log(
          `[AUDIT] Admin ${user.id} (${user.email}) changed password for user ${params.id} (${target.email})`,
        );
      }

      return { ok: true };
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        currentPassword: t.Optional(t.String()),
        newPassword: t.String({ minLength: 8 }),
      }),
    },
  )

  // Delete user
  .delete(
    "/users/:id",
    async ({ params, user, status }) => {
      if (params.id === user.id) return status(400, "Cannot delete yourself");
      await db.delete(users).where(eq(users.id, params.id));
      return { ok: true };
    },
    { params: t.Object({ id: t.String() }) },
  )

  // List invite links
  .get("/invite-links", async () => {
    return db.query.inviteLinks.findMany({
      orderBy: (i, { desc }) => desc(i.createdAt),
    });
  })

  // Create invite link
  .post(
    "/invite-links",
    async ({ body, user }) => {
      const token = randomBytes(24).toString("hex");
      const expiresAt = new Date(
        Date.now() + (body.expiresInHours || 72) * 60 * 60 * 1000,
      );
      const [link] = await db
        .insert(inviteLinks)
        .values({
          token,
          role: body.role,
          createdById: user.id,
          expiresAt,
          maxUses: body.maxUses || 1,
        })
        .returning();
      return link;
    },
    {
      body: t.Object({
        role: tUserRole,
        maxUses: t.Optional(t.Number()),
        expiresInHours: t.Optional(t.Number()),
      }),
    },
  )

  // Delete invite link
  .delete(
    "/invite-links/:id",
    async ({ params }) => {
      await db.delete(inviteLinks).where(eq(inviteLinks.id, params.id));
      return { ok: true };
    },
    { params: t.Object({ id: t.String() }) },
  );
