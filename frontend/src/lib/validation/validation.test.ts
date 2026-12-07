import { describe, expect, it } from "vitest";

import type { PublicIntake } from "@/lib/api/types";

import { isValidContact, validateComplaint } from "./complaint";
import { isValidReference, normalizeReference } from "./reference";

const valid: PublicIntake = {
  title: "Unpaid wages at a depot",
  summary: "Workers say wages stopped in October and nobody responds.",
  county: "Kisumu",
  category: "labour",
  complainant_name: "Peter Otieno",
  complainant_contact: "0712 345 678",
  consent_given: true,
};

describe("validateComplaint", () => {
  it("accepts a complete complaint", () => {
    expect(validateComplaint(valid)).toEqual({});
  });

  it("flags every missing required field", () => {
    const errors = validateComplaint({
      title: "",
      summary: "",
      county: "",
      category: "",
      complainant_name: "",
      complainant_contact: "",
      consent_given: false,
    });
    expect(Object.keys(errors).sort()).toEqual(
      [
        "category",
        "complainant_contact",
        "complainant_name",
        "consent_given",
        "county",
        "summary",
        "title",
      ].sort(),
    );
  });

  it("requires consent", () => {
    expect(validateComplaint({ ...valid, consent_given: false }).consent_given).toBeDefined();
  });

  it("rejects a too-short description after trimming whitespace", () => {
    expect(validateComplaint({ ...valid, summary: "   short   " }).summary).toBeDefined();
  });
});

describe("isValidContact", () => {
  it.each(["0712345678", "0112 345 678", "+254712345678", "254-712-345-678", "jane@example.com"])(
    "accepts %s",
    (value) => expect(isValidContact(value)).toBe(true),
  );

  it.each(["12345", "0812345678", "not-an-email", "jane@", ""])("rejects %s", (value) =>
    expect(isValidContact(value)).toBe(false),
  );
});

describe("case references", () => {
  it("normalizes case and whitespace", () => {
    expect(normalizeReference("  haki-2026-000021 ")).toBe("HAKI-2026-000021");
  });

  it("validates the HAKI-YYYY-NNNNNN format", () => {
    expect(isValidReference("haki-2026-000021")).toBe(true);
    expect(isValidReference("HAKI-2026-21")).toBe(false);
    expect(isValidReference("CASE-2026-000021")).toBe(false);
  });
});
