import type { PublicIntake } from "@/lib/api/types";

export type ComplaintField = keyof PublicIntake;
export type ComplaintErrors = Partial<Record<ComplaintField, string>>;

export const COMPLAINT_LIMITS = {
  titleMin: 3,
  titleMax: 300,
  summaryMin: 20,
  summaryMax: 5000,
  nameMax: 200,
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Kenyan mobile numbers: 07XXXXXXXX, 01XXXXXXXX, +2547XXXXXXXX, 2541XXXXXXXX
const KE_PHONE_RE = /^(?:\+?254|0)[17]\d{8}$/;

export function isValidContact(value: string): boolean {
  const trimmed = value.trim();
  if (EMAIL_RE.test(trimmed)) return true;
  return KE_PHONE_RE.test(trimmed.replace(/[\s-]/g, ""));
}

/** Client-side validation. The backend remains the final authority. */
export function validateComplaint(values: PublicIntake): ComplaintErrors {
  const errors: ComplaintErrors = {};
  const title = values.title.trim();
  const summary = values.summary.trim();
  const name = values.complainant_name.trim();
  const contact = values.complainant_contact.trim();

  if (title.length < COMPLAINT_LIMITS.titleMin) {
    errors.title = `Give your complaint a short title (at least ${COMPLAINT_LIMITS.titleMin} characters).`;
  } else if (title.length > COMPLAINT_LIMITS.titleMax) {
    errors.title = `Keep the title under ${COMPLAINT_LIMITS.titleMax} characters.`;
  }

  if (summary.length < COMPLAINT_LIMITS.summaryMin) {
    errors.summary = `Describe what happened in at least ${COMPLAINT_LIMITS.summaryMin} characters.`;
  } else if (summary.length > COMPLAINT_LIMITS.summaryMax) {
    errors.summary = `Keep the description under ${COMPLAINT_LIMITS.summaryMax} characters.`;
  }

  if (!values.county) errors.county = "Select the county where this happened.";
  if (!values.category) errors.category = "Select the type of complaint.";

  if (!name) {
    errors.complainant_name = "Enter your full name.";
  } else if (name.length > COMPLAINT_LIMITS.nameMax) {
    errors.complainant_name = `Keep your name under ${COMPLAINT_LIMITS.nameMax} characters.`;
  }

  if (!contact) {
    errors.complainant_contact = "Enter a phone number or email so we can update you.";
  } else if (!isValidContact(contact)) {
    errors.complainant_contact =
      "Enter a valid email or Kenyan phone number, e.g. 0712 345 678.";
  }

  if (!values.consent_given) {
    errors.consent_given = "You must give consent before we can open a case.";
  }

  return errors;
}
