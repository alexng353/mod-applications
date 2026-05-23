import { Elysia, t } from "elysia";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import { years } from "../../db/schema";
import { requireAdmin } from "../auth/guards";

export const settingsModule = new Elysia({ prefix: "/settings" })
  .use(requireAdmin)

  .get("/years", async () => {
    return db.query.years.findMany({ orderBy: (y, { desc }) => desc(y.year) });
  })

  .post(
    "/years",
    async ({ body }) => {
      const { submissionDeadline, formSlug, ...rest } = body;
      const [year] = await db
        .insert(years)
        .values({
          ...rest,
          formSlug: formSlug ?? String(body.year),
          submissionDeadline: submissionDeadline
            ? new Date(submissionDeadline)
            : null,
        })
        .returning();
      return year;
    },
    {
      body: t.Object({
        year: t.Number(),
        eventName: t.String(),
        description: t.Optional(t.String()),
        submissionDeadline: t.Optional(t.Nullable(t.String())),
        formSlug: t.Optional(t.Nullable(t.String())),
        tosText: t.String(),
        emailDomainRestriction: t.Optional(t.Nullable(t.String())),
      }),
    },
  )

  .patch(
    "/years/:id",
    async ({ params, body }) => {
      const updateData: Record<string, unknown> = {
        ...body,
        updatedAt: new Date(),
      };
      if (body.submissionDeadline !== undefined) {
        updateData.submissionDeadline = body.submissionDeadline
          ? new Date(body.submissionDeadline)
          : null;
      }

      const [updated] = await db
        .update(years)
        .set(updateData)
        .where(eq(years.id, params.id))
        .returning();
      return updated;
    },
    {
      params: t.Object({ id: t.String() }),
      body: t.Object({
        eventName: t.Optional(t.String()),
        description: t.Optional(t.String()),
        submissionDeadline: t.Optional(t.Nullable(t.String())),
        formSlug: t.Optional(t.Nullable(t.String())),
        tosText: t.Optional(t.String()),
        emailDomainRestriction: t.Optional(t.Nullable(t.String())),
      }),
    },
  )

  .post(
    "/years/:id/activate",
    async ({ params }) => {
      const [updated] = await db.transaction(async (tx) => {
        await tx.update(years).set({ isActive: false });
        return tx
          .update(years)
          .set({ isActive: true })
          .where(eq(years.id, params.id))
          .returning();
      });
      return updated;
    },
    { params: t.Object({ id: t.String() }) },
  );
