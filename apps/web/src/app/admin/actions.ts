"use server";

import { revalidatePath } from "next/cache";
import { logAdminAction } from "@/lib/admin-audit";
import { requirePlatformAdmin } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";

// Every action: check the admin's role first, change data with the service client, write the audit log, refresh the page.
// They are used as plain <form action> handlers, so they return nothing.

const str = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string).trim() : "");
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const SUB_STATUSES = ["trialing", "active", "past_due", "cancelled", "expired"];

export async function setSalonSuspended(form: FormData) {
  const { user } = await requirePlatformAdmin("salons");
  const id = str(form, "business_id");
  const suspended = str(form, "suspended") === "true";
  if (!isUuid(id)) return;
  const { error } = await createServiceClient().from("businesses").update({ is_suspended: suspended }).eq("id", id);
  if (error) return;
  await logAdminAction(user.id, suspended ? "suspend_salon" : "unsuspend_salon", "businesses", id);
  revalidatePath("/admin/salons", "layout");
}

export async function setSalonPlan(form: FormData) {
  const { user } = await requirePlatformAdmin("salons");
  const id = str(form, "business_id");
  const [plan, billingPeriod] = str(form, "plan").split("_");
  if (!isUuid(id) || !["starter", "pro"].includes(plan) || !["monthly", "yearly"].includes(billingPeriod)) return;
  const { error } = await createServiceClient().from("businesses").update({ plan, billing_period: billingPeriod }).eq("id", id);
  if (error) return;
  await logAdminAction(user.id, "set_plan", "businesses", id, { plan, billing_period: billingPeriod });
  revalidatePath("/admin/salons", "layout");
}

export async function extendTrial(form: FormData) {
  const { user } = await requirePlatformAdmin("salons");
  const id = str(form, "business_id");
  const days = Number(str(form, "days"));
  if (!isUuid(id) || !Number.isInteger(days) || days < 1 || days > 90) return;
  const db = createServiceClient();
  const { data: b } = await db.from("businesses").select("trial_ends_at").eq("id", id).maybeSingle();
  if (!b) return;
  // Extend from today if the trial already ended, otherwise from its current end.
  const base = Math.max(Date.now(), new Date(b.trial_ends_at as string).getTime());
  const next = new Date(base + days * 86_400_000).toISOString();
  const { error } = await db.from("businesses").update({ trial_ends_at: next, subscription_status: "trialing" }).eq("id", id).neq("subscription_status", "active");
  if (error) return;
  await logAdminAction(user.id, "extend_trial", "businesses", id, { days, trial_ends_at: next });
  revalidatePath("/admin/salons", "layout");
}

export async function setSubscriptionStatus(form: FormData) {
  const { user } = await requirePlatformAdmin("salons");
  const id = str(form, "business_id");
  const status = str(form, "status");
  if (!isUuid(id) || !SUB_STATUSES.includes(status)) return;
  const { error } = await createServiceClient().from("businesses").update({ subscription_status: status }).eq("id", id);
  if (error) return;
  await logAdminAction(user.id, "set_subscription_status", "businesses", id, { status });
  revalidatePath("/admin/salons", "layout");
}

export async function setUserDisabled(form: FormData) {
  const { user } = await requirePlatformAdmin("users");
  const id = str(form, "user_id");
  const disabled = str(form, "disabled") === "true";
  if (!isUuid(id) || id === user.id) return;
  const db = createServiceClient();
  // Never lock out another admin from here; change their platform role in SQL first.
  const { data: target } = await db.from("profiles").select("platform_role").eq("id", id).maybeSingle();
  if (target?.platform_role) return;
  const { error } = await db.auth.admin.updateUserById(id, { ban_duration: disabled ? "876000h" : "none" });
  if (error) return;
  await logAdminAction(user.id, disabled ? "disable_user" : "enable_user", "profiles", id);
  revalidatePath("/admin/users");
}

export async function updateSupportItem(form: FormData) {
  const { user } = await requirePlatformAdmin("support");
  const id = str(form, "id");
  const kind = str(form, "kind");
  const status = str(form, "status");
  const note = str(form, "note").slice(0, 1000);
  const allowed = kind === "contact" ? ["new", "replied", "closed"] : ["new", "contacted", "onboarded", "not_interested"];
  if (!isUuid(id) || !allowed.includes(status)) return;
  const table = kind === "contact" ? "contact_messages" : "callback_requests";
  const { error } = await createServiceClient().from(table).update({ status, admin_note: note || null }).eq("id", id);
  if (error) return;
  await logAdminAction(user.id, "update_support_item", table, id, { status, note: note || null });
  revalidatePath("/admin/support");
  revalidatePath("/admin");
}

export async function setReviewHidden(form: FormData) {
  const { user } = await requirePlatformAdmin("reviews");
  const id = str(form, "review_id");
  const hidden = str(form, "hidden") === "true";
  if (!isUuid(id)) return;
  const { error } = await createServiceClient().from("reviews").update({ is_hidden: hidden }).eq("id", id);
  if (error) return;
  await logAdminAction(user.id, hidden ? "hide_review" : "unhide_review", "reviews", id);
  revalidatePath("/admin/reviews");
}

export async function endFeaturedListing(form: FormData) {
  const { user } = await requirePlatformAdmin("revenue");
  const id = str(form, "id");
  if (!isUuid(id)) return;
  const { error } = await createServiceClient().from("featured_listings").update({ ends_at: new Date().toISOString() }).eq("id", id).eq("status", "active");
  if (error) return;
  await logAdminAction(user.id, "end_featured_listing", "featured_listings", id);
  revalidatePath("/admin/revenue");
}
