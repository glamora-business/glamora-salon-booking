/** Who may do what inside a salon's dashboard. The owner always has full access. */
export type BusinessRole = "owner" | "manager" | "receptionist" | "stylist";
export type TeamRole = Exclude<BusinessRole, "owner">;
/** owner: owner only. manage: owner + manager. operate: + receptionist. team: everyone on the team. */
export type AccessLevel = "owner" | "manage" | "operate" | "team";

export const TEAM_ROLES: TeamRole[] = ["manager", "receptionist", "stylist"];

const ALLOWED: Record<AccessLevel, BusinessRole[]> = {
  owner: ["owner"],
  manage: ["owner", "manager"],
  operate: ["owner", "manager", "receptionist"],
  team: ["owner", "manager", "receptionist", "stylist"],
};

export function hasAccess(role: BusinessRole | null | undefined, level: AccessLevel): boolean {
  return !!role && ALLOWED[level].includes(role);
}

/** The access level each dashboard section needs. Sections not listed are owner only. */
const SECTION_LEVEL: Record<string, AccessLevel> = {
  today: "operate",
  calendar: "team",
  clients: "operate",
  services: "manage",
  team: "manage",
  reports: "manage",
  insights: "manage",
  closures: "manage",
  packages: "manage",
  activity: "manage",
  cash: "operate",
  inventory: "operate",
  "staff-pay": "manage",
  share: "manage",
};

export function sectionLevel(section: string): AccessLevel {
  return SECTION_LEVEL[section] ?? "owner";
}

export function canSeeSection(role: BusinessRole | null | undefined, section: string): boolean {
  return hasAccess(role, sectionLevel(section));
}

export function isTeamRole(value: unknown): value is TeamRole {
  return typeof value === "string" && (TEAM_ROLES as string[]).includes(value);
}

/** The sections pinned to the phone's bottom bar, in order. Everything else is under "More". */
const BOTTOM_BAR_ORDER = ["today", "calendar", "clients", "cash"];

export function bottomBarSections(role: BusinessRole | null | undefined, limit = 4): string[] {
  return BOTTOM_BAR_ORDER.filter((s) => canSeeSection(role, s)).slice(0, limit);
}
