import { describe, expect, it } from "vitest";

import { DEFAULT_STAFF_PATH, safeRedirectPath } from "./redirect";

describe("safeRedirectPath", () => {
  it("keeps same-origin relative paths", () => {
    expect(safeRedirectPath("/cases/123?tab=evidence")).toBe("/cases/123?tab=evidence");
  });

  it.each([
    null,
    undefined,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "/login?next=/cases",
  ])("falls back for %s", (value) => {
    expect(safeRedirectPath(value)).toBe(DEFAULT_STAFF_PATH);
  });
});
