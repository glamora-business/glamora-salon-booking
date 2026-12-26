/**
 * Digits for a wa.me link, with the country code. Accepts "98765 43210", "09876543210", "+91 98765-43210" and
 * "919876543210". Returns null when the number cannot be an Indian mobile or a full international number.
 */
export function whatsappDigits(phone: string | null | undefined, defaultCountry = "91"): string | null {
  const raw = (phone ?? "").trim();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+")) return digits.length >= 11 && digits.length <= 15 ? digits : null;
  if (digits.length === 10) return `${defaultCountry}${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `${defaultCountry}${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith(defaultCountry)) return digits;
  return null;
}

/** A wa.me chat link with an optional prefilled message, or null when the phone number is not usable. */
export function whatsappChatUrl(phone: string | null | undefined, message?: string): string | null {
  const d = whatsappDigits(phone);
  return d ? `https://wa.me/${d}${message ? `?text=${encodeURIComponent(message)}` : ""}` : null;
}
