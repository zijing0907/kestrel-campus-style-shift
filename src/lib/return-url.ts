/** Pages that must never be a sign-in destination (they would loop). */
const PUBLIC_PATHS = new Set(["/auth", "/reset-password"]);

/**
 * Turns the page a visitor came from into a safe in-app destination, or null.
 * The value is parsed against this site's origin: it must stay on the same origin and its
 * path must start with a single "/". Query strings are kept as they are, colons included
 * (Coursework links use ?now=2026-12-10T09:00).
 */
export function safeReturnPath(returnUrl: unknown, origin: string): string | null {
  if (typeof returnUrl !== "string" || returnUrl.length === 0 || returnUrl.length > 2000) return null;
  if (!returnUrl.startsWith("/") || returnUrl.startsWith("//")) return null;
  let url: URL;
  try {
    url = new URL(returnUrl, origin);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  if (!url.pathname.startsWith("/") || url.pathname.startsWith("//")) return null;
  if (PUBLIC_PATHS.has(url.pathname)) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Where to send someone after sign-in: the page they came from, otherwise the dashboard. */
export function destinationAfterSignIn(returnUrl: unknown, origin: string): string {
  return safeReturnPath(returnUrl, origin) ?? "/";
}

/** Remembers the return page across a social sign-in round trip (this tab only). */
export const RETURN_STORAGE_KEY = "kestrel:return-to";
