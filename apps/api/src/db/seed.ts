import { db } from "./index";
import { users, years } from "./schema";

async function seed() {
  console.log("Seeding database...");

  // Create default admin
  const passwordHash = await Bun.password.hash("admin123");
  const [admin] = await db
    .insert(users)
    .values({
      email: "admin@mod-applications.local",
      passwordHash,
      role: "admin",
      name: "Default Admin",
    })
    .onConflictDoNothing()
    .returning();

  if (admin) {
    console.log(`Created admin: ${admin.email}`);
  }

  // Create sample year
  const [year] = await db
    .insert(years)
    .values({
      year: 2026,
      eventName: "Discord Moderator Applications 2026",
      description: "Apply to help moderate the community Discord server.",
      tosText:
        "Moderators are expected to act fairly, protect private information, de-escalate conflict, and follow staff direction.",
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  if (year) {
    console.log(`Created year: ${year.year}`);
  }

  console.log("Seed complete.");
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
