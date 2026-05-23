import { describe, expect, test } from "bun:test";
import { generateConfirmationNumber } from "./confirmation";

describe("generateConfirmationNumber", () => {
  test("uses moderator application year and month prefix", () => {
    const ref = generateConfirmationNumber(
      2026,
      new Date("2026-05-15T12:00:00Z"),
    );

    expect(ref).toMatch(/^MA-2026-05-[A-Z2-9]{4}$/);
  });
});
