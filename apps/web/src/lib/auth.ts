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

/** For /business pages: signed-in owner with a business, else redirect. */
export async function requireBusiness() {
  const user = await requireUser("/business");
  const business = await getCurrentBusiness();
  if (!business) redirect("/business/onboarding");
  const supabase = await createClient();
  return { user, business, supabase };
}
