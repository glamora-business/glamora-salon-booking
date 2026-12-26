const HOSTS = ["google.com", "g.page", "g.co", "maps.app.goo.gl", "goo.gl"];

/**
 * A Google review/maps link a salon pasted. Returns the cleaned https URL, "" for empty input (clears the field),
 * or null when it is not an https link on a Google domain.
 */
export function cleanGoogleReviewUrl(input: string | null | undefined): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return "";
  if (raw.length > 500) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  return HOSTS.some((h) => host === h || host.endsWith(`.${h}`)) ? u.toString() : null;
}
