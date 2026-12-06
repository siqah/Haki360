const HAS_TIMEZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * The backend serialises some timestamps without a timezone suffix, but they
 * are stored in UTC. Treat any timestamp without an offset as UTC so it is not
 * misread as the viewer's local time.
 */
export function parseApiDate(value: string): Date {
  return new Date(HAS_TIMEZONE.test(value) ? value : `${value}Z`);
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-KE", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Africa/Nairobi",
});

/** Formats an API timestamp in East Africa Time, e.g. "15 November 2026 at 22:42". */
export function formatDateTime(value: string): string {
  return dateTimeFormatter.format(parseApiDate(value));
}
