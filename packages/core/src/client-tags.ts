export const CLIENT_TAGS = ["vip", "allergy", "sensitive_skin", "patch_test", "prefers_quiet"] as const;
export type ClientTag = (typeof CLIENT_TAGS)[number];

export const CLIENT_TAG_LABEL: Record<ClientTag, string> = {
  vip: "VIP",
  allergy: "Allergy",
  sensitive_skin: "Sensitive skin",
  patch_test: "Patch test needed",
  prefers_quiet: "Prefers quiet",
};

/** Tags that are about the client's safety and should stand out. */
export const SAFETY_TAGS: ClientTag[] = ["allergy", "sensitive_skin", "patch_test"];

export const isClientTag = (v: unknown): v is ClientTag => typeof v === "string" && (CLIENT_TAGS as readonly string[]).includes(v);

/** Keeps only known tags, once each, in the order they are defined. Accepts form values of any type. */
export function normalizeTags(input: unknown[]): ClientTag[] {
  const wanted = new Set(input.filter(isClientTag));
  return CLIENT_TAGS.filter((t) => wanted.has(t));
}
