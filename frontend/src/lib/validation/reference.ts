/** Case references look like HAKI-2026-000021 (backend/app/modules/cases/reference.py). */
export const REFERENCE_PATTERN = /^HAKI-\d{4}-\d{6}$/;

/** Uppercases and strips whitespace so "haki-2026-000021 " becomes "HAKI-2026-000021". */
export function normalizeReference(input: string): string {
  return input.replace(/\s+/g, "").toUpperCase();
}

export function isValidReference(input: string): boolean {
  return REFERENCE_PATTERN.test(normalizeReference(input));
}
