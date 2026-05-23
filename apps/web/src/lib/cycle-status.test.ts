import { describe, expect, test } from "bun:test";
import { getCycleStatus } from "./cycle-status";

describe("getCycleStatus", () => {
  test("marks active open cycles", () => {
    expect(
      getCycleStatus(
        {
          isActive: true,
          submissionDeadline: "2026-06-01T00:00:00.000Z",
        },
        new Date("2026-05-01T00:00:00.000Z"),
      ),
    ).toEqual({ label: "Active", tone: "green" });
  });

  test("marks cycles closed after the submission deadline", () => {
    expect(
      getCycleStatus(
        {
          isActive: true,
          submissionDeadline: "2026-04-01T00:00:00.000Z",
        },
        new Date("2026-05-01T00:00:00.000Z"),
      ),
    ).toEqual({ label: "Closed", tone: "red" });
  });
});
