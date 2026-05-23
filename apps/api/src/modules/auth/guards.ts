import { Elysia } from "elysia";
import { db } from "../../db";
import {
  sessions,
  applicantSessions,
  users,
  applicants,
} from "../../db/schema";
import { eq, and, gt } from "drizzle-orm";

export const requireAdmin = new Elysia({ name: "requireAdmin" }).derive(
  { as: "scoped" },
  async ({ cookie, status }) => {
    const token = cookie.admin_session?.value as string | undefined;
    if (!token) return status(401, "Not authenticated");

    const session = await db.query.sessions.findFirst({
      where: and(
        eq(sessions.sessionToken, token),
        gt(sessions.expiresAt, new Date()),
      ),
    });
    if (!session) return status(401, "Session expired");

    const user = await db.query.users.findFirst({
      where: eq(users.id, session.userId),
    });
    if (!user) return status(401, "User not found");
    if (user.role !== "admin") return status(403, "Admin access required");

    return { user };
  },
);

export const requireStaff = new Elysia({ name: "requireStaff" }).derive(
  { as: "scoped" },
  async ({ cookie, status }) => {
    const token = cookie.admin_session?.value as string | undefined;
    if (!token) return status(401, "Not authenticated");

    const session = await db.query.sessions.findFirst({
      where: and(
        eq(sessions.sessionToken, token),
        gt(sessions.expiresAt, new Date()),
      ),
    });
    if (!session) return status(401, "Session expired");

    const user = await db.query.users.findFirst({
      where: eq(users.id, session.userId),
    });
    if (!user) return status(401, "User not found");
    if (user.role !== "admin" && user.role !== "reviewer")
      return status(403, "Staff access required");

    return { user };
  },
);

export const requireApplicant = new Elysia({ name: "requireApplicant" }).derive(
  { as: "scoped" },
  async ({ cookie, status }) => {
    const token = cookie.applicant_session?.value as string | undefined;
    if (!token) return status(401, "Not authenticated");

    const session = await db.query.applicantSessions.findFirst({
      where: and(
        eq(applicantSessions.sessionToken, token),
        gt(applicantSessions.expiresAt, new Date()),
      ),
    });
    if (!session) return status(401, "Session expired");

    const applicant = await db.query.applicants.findFirst({
      where: eq(applicants.id, session.applicantId),
    });
    if (!applicant) return status(401, "Applicant not found");

    return { applicant };
  },
);
