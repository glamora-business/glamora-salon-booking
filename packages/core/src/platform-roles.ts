/** Who may do what inside the Glamora admin (/admin). Separate from a salon's own team roles. */
export type PlatformRole = "super_admin" | "support";

export const PLATFORM_ROLES: PlatformRole[] = ["super_admin", "support"];

/** Admin sections a support agent may use. Everything else is super admin only. */
const SUPPORT_SECTIONS = ["users", "support", "reviews"];

export function isPlatformRole(value: unknown): value is PlatformRole {
  return typeof value === "string" && (PLATFORM_ROLES as string[]).includes(value);
}

/** `section` is the first path segment after /admin; the overview is "". */
export function canSeeAdminSection(role: PlatformRole | null | undefined, section: string): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;
  return SUPPORT_SECTIONS.includes(section);
}
