import { describe, expect, it } from "vitest";

import { formatDateTime, parseApiDate } from "./date";

describe("parseApiDate", () => {
  it("treats timestamps without an offset as UTC", () => {
    expect(parseApiDate("2026-11-15T19:42:40.092749").toISOString()).toBe(
      "2026-11-15T19:42:40.092Z",
    );
  });

  it("respects explicit offsets", () => {
    expect(parseApiDate("2026-11-15T19:42:40+03:00").toISOString()).toBe(
      "2026-11-15T16:42:40.000Z",
    );
    expect(parseApiDate("2026-11-15T19:42:40Z").toISOString()).toBe("2026-11-15T19:42:40.000Z");
  });
});

describe("formatDateTime", () => {
  it("formats in East Africa Time (UTC+3)", () => {
    expect(formatDateTime("2026-11-15T19:42:40")).toMatch(/15 November 2026.*22:42/);
  });
});
