"use server";

import { isTeamRole } from "@app/core";
import { revalidatePath } from "next/cache";
import { site } from "@/config/site";
import { requireBusiness } from "@/lib/auth";
import { esc, sendEmail } from "@/lib/email";
import type { FormState } from "../actions";

const ROLE_TEXT = { manager: "manager", receptionist: "receptionist", stylist: "stylist" } as const;

/** Owner only: invite someone by email. They get access when they sign in with that email address. */
export async function inviteMember(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase, user } = await requireBusiness();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const role = String(form.get("role") ?? "");
  const staffId = String(form.get("staff_id") ?? "") || null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) return { error: "Enter a valid email address." };
  if (!isTeamRole(role)) return { error: "Choose a role." };
  if (role === "stylist" && !staffId) return { error: "Choose which team calendar this stylist works on." };
  if (email === (user.email ?? "").toLowerCase()) return { error: "You are the owner already." };

  const { error } = await supabase.from("business_members").insert({ business_id: business.id, invited_email: email, role, staff_id: role === "stylist" ? staffId : null });
  if (error) {
    if (error.code === "23505") return { error: "This email has already been invited." };
    return { error: "Could not send the invitation. Please try again." };
  }

  await sendEmail({
    to: email,
    subject: `${business.name} invited you to Glamora`,
    html: `<p>${esc(business.name)} added you to their team on ${esc(site.name)} as a <b>${ROLE_TEXT[role]}</b>.</p>
      <p>Sign up or log in with <b>${esc(email)}</b> to get access:</p>
      <p><a href="${esc(site.url)}/login?next=/business/calendar">${esc(site.url)}/login</a></p>`,
  }).catch((e) => console.error("invite email failed", (e as Error).message));

  revalidatePath("/business/team");
  return { ok: true };
}

export async function removeMember(id: string) {
  const { business, supabase } = await requireBusiness();
  await supabase.from("business_members").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/team");
}
