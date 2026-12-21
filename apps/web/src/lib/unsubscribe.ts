import { createHmac, timingSafeEqual } from "node:crypto";

// A link in every marketing email lets the client opt out without logging in. The token is the client id plus an
// HMAC signature, so it cannot be guessed or forged for another client.
function secret(): string | null {
  return process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || null;
}

const sign = (clientId: string, key: string) => createHmac("sha256", key).update(`unsubscribe:${clientId}`).digest("base64url");

export function unsubscribeToken(clientId: string): string | null {
  const key = secret();
  return key ? `${clientId}.${sign(clientId, key)}` : null;
}

/** Returns the client id when the token is genuine, otherwise null. */
export function verifyUnsubscribeToken(token: string | null | undefined): string | null {
  const key = secret();
  if (!key || !token) return null;
  const [clientId, sig, ...rest] = token.split(".");
  if (!clientId || !sig || rest.length || !/^[0-9a-f-]{36}$/i.test(clientId)) return null;
  const expected = Buffer.from(sign(clientId, key));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given) ? clientId : null;
}
