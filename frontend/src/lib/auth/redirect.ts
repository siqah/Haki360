export const DEFAULT_STAFF_PATH = "/cases";

/**
 * Only allow same-origin relative paths as post-login redirects, so a crafted
 * link like /login?next=https://evil.example cannot send users off-site.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback: string = DEFAULT_STAFF_PATH,
): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  if (next.startsWith("/login")) return fallback;
  return next;
}
