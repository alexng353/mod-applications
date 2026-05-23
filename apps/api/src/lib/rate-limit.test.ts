import { describe, expect, test } from "bun:test";
import { checkRateLimit } from "./rate-limit";

describe("checkRateLimit", () => {
  test("does not block local development when NODE_ENV is not production", () => {
    const key = `dev-login:${Date.now()}`;

    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit(key, 1, 60_000).allowed).toBe(true);
    }
  });
});
