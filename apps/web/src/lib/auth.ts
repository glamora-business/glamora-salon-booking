import { canSeeAdminSection, hasAccess, hasFeature, isPlatformRole, type AccessLevel, type Business, type BusinessRole, type PlatformRole, type ProFeature } from "@app/core";
import { getMyBusiness } from "@app/db";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient, isSupabaseConfigured } from "./supabase/server";

export const getUser = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export async function requireUser(next = "/account") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export const getProfile = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data as {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    avatar_url: string | null;
    whatsapp_opt_in: boolean;
    gender: "female" | "male" | "other" | null;
    preferred_locale: "en" | "hi" | null;
  } | null;
});

export const getCurrentBusiness = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  return getMyBusiness(supabase, user.id);
});

export type BusinessAccess = { business: Business; role: BusinessRole; staffId: string | null };

async function lookupAccess(userId: string): Promise<BusinessAccess | null> {
  const supabase = await createClient();
  const own = await getMyBusiness(supabase, userId);
  if (own) return { business: own, role: "owner", staffId: null };
  const { data: m } = await supabase.from("business_members").select("business_id, role, staff_id").eq("user_id", userId).limit(1).maybeSingle();
  if (!m) return null;
  const { data: business } = await supabase.from("businesses").select("*").eq("id", m.business_id).maybeSingle<Business>();
  return business ? { business, role: m.role as BusinessRole, staffId: (m.staff_id as string | null) ?? null } : null;
}

/** The salon the signed-in user owns or works for, with their role. Cheap; safe to call from public pages. */
export const getBusinessAccess = cache(async () => {
  const user = await getUser();
  return user ? lookupAccess(user.id) : null;
});

/** Like getBusinessAccess, but first links any pending team invitation sent to this user's email. Used by the dashboard. */
export const getBusinessAccessClaiming = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const found = await lookupAccess(user.id);
  if (found) return found;
  const supabase = await createClient();
  const { data: claimed } = await supabase.rpc("claim_team_invites");
  return claimed ? lookupAccess(user.id) : null;
});

/**
 * For /business pages: a signed-in owner or team member with enough access, else redirect. Owner only by default.
 * Pass `feature` for a Pro-only section: a Starter salon is sent to Billing (team members to the calendar).
 */
export async function requireBusiness(level: AccessLevel = "owner", feature?: ProFeature) {
  const user = await requireUser("/business");
  const access = await getBusinessAccessClaiming();
  if (!access) redirect("/business/onboarding");
  if (!hasAccess(access.role, level)) redirect("/business/calendar");
  if (feature && !hasFeature(access.business, feature)) redirect(access.role === "owner" ? "/business/billing?upgrade=1" : "/business/calendar");
  const supabase = await createClient();
  return { user, business: access.business, role: access.role, staffId: access.staffId, supabase };
}

/** The signed-in user's Glamora platform role (super_admin or support), or null for everyone else. */
export const getPlatformRole = cache(async (): Promise<PlatformRole | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("platform_role").eq("id", user.id).maybeSingle();
  const role = (data as { platform_role?: unknown } | null)?.platform_role;
  return isPlatformRole(role) ? role : null;
});

/** For /admin pages and actions: only Glamora admins get through. `section` is the first path segment after /admin. */
export async function requirePlatformAdmin(section = "") {
  const user = await requireUser("/admin");
  const role = await getPlatformRole();
  if (!role) redirect("/");
  if (!canSeeAdminSection(role, section)) redirect("/admin/support");
  return { user, role };
}
