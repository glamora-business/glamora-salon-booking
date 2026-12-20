/** Instagram allows 150 characters in a bio. */
export const INSTAGRAM_BIO_LIMIT = 150;

/** Short bio line that points to the booking link. Trimmed to Instagram's limit, never cut mid-word. */
export function instagramBio(input: { name: string; category?: string | null; city?: string | null }): string {
  const place = input.city ? ` in ${input.city}` : "";
  const kind = input.category ? `${input.category}${place}` : place.trim();
  const base = [input.name.trim(), kind].filter(Boolean).join(" | ");
  const line = `${base}\nBook online 24/7 👇`;
  if (line.length <= INSTAGRAM_BIO_LIMIT) return line;
  const tail = "\nBook online 24/7 👇";
  const room = INSTAGRAM_BIO_LIMIT - tail.length - 1;
  const cut = base.slice(0, room);
  const trimmed = cut.includes(" ") ? cut.slice(0, cut.lastIndexOf(" ")) : cut;
  return `${trimmed.trimEnd()}…${tail}`;
}

/** Message a salon can paste into WhatsApp or a story. */
export function whatsappInvite(input: { name: string; url: string }): string {
  return `Book your next appointment at ${input.name} online: ${input.url}`;
}
