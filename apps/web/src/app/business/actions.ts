"use server";

import {
  businessSchema,
  clientSchema,
  emptyToNull,
  isValidBirthday,
  istDateString,
  istToDate,
  serviceSchema,
  slugify,
  staffSchema,
  type AppointmentStatus,
  normalizeTags,
} from "@app/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireBusiness, requireUser } from "@/lib/auth";
import { processPendingRefunds } from "@/lib/refunds";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: boolean; id?: string } | undefined;

const OVERLAP = "23P01";

function firstIssue(err: { issues: { path: PropertyKey[]; message: string }[] }) {
  const i = err.issues[0];
  return i ? `${String(i.path[0] ?? "")}: ${i.message}`.replace(/^: /, "") : "Invalid input";
}

function formObject(form: FormData) {
  return Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
}

// ------------------------------------------------------------------ business

export async function createBusiness(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/business/onboarding");
  const parsed = businessSchema.safeParse(formObject(form));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const supabase = await createClient();

  const base = slugify(`${parsed.data.name} ${parsed.data.area || parsed.data.city}`) || "salon";
  const { data: taken } = await supabase.from("businesses").select("slug").like("slug", `${base}%`);
  const slug = taken?.some((t) => t.slug === base) ? `${base}-${Math.random().toString(36).slice(2, 6)}` : base;

  const { data: business, error } = await supabase
    .from("businesses")
    .insert({ ...emptyToNull(parsed.data), owner_id: user.id, slug, email: parsed.data.email || user.email })
    .select("id")
    .single();
  if (error) return { error: error.code === "23505" ? "You already have a business set up." : error.message };

  // The owner is the first team member, working Mon–Sat 10am–8pm.
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
  const { data: staff } = await supabase
    .from("staff")
    .insert({ business_id: business.id, name: profile?.full_name || "Owner", title: "Owner" })
    .select("id")
    .single();
  if (staff) {
    await supabase.from("staff_hours").insert(
      [1, 2, 3, 4, 5, 6].map((weekday) => ({ staff_id: staff.id, business_id: business.id, weekday, start_time: "10:00", end_time: "20:00" })),
    );
  }
  await supabase.from("service_categories").insert({ business_id: business.id, name: "Popular", sort_order: 0 });

  redirect("/business/services?welcome=1");
}

export async function updateBusiness(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const parsed = businessSchema.safeParse(formObject(form));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { error } = await supabase
    .from("businesses")
    .update({ ...emptyToNull(parsed.data), is_published: form.get("is_published") === "on" })
    .eq("id", business.id);
  if (error) return { error: error.message };
  revalidatePath("/business", "layout");
  return { ok: true };
}

export async function setCoverUrl(url: string | null) {
  const { business, supabase } = await requireBusiness();
  await supabase.from("businesses").update({ cover_url: url }).eq("id", business.id);
  revalidatePath("/business/settings");
}

// ------------------------------------------------------------------ services

export async function saveService(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("manage");
  const raw = formObject(form);
  const parsed = serviceSchema.safeParse({ ...raw, online_booking: form.get("online_booking") === "on" });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const row = { ...emptyToNull(parsed.data), business_id: business.id };
  const id = raw.id || null;

  const res = id
    ? await supabase.from("services").update(row).eq("id", id).eq("business_id", business.id).select("id").single()
    : await supabase.from("services").insert(row).select("id").single();
  if (res.error) return { error: res.error.message };
  const serviceId = res.data.id as string;

  const staffIds = form.getAll("staff_ids").map(String);
  await supabase.from("staff_services").delete().eq("service_id", serviceId);
  if (staffIds.length) {
    await supabase.from("staff_services").insert(staffIds.map((staff_id) => ({ staff_id, service_id: serviceId, business_id: business.id })));
  }
  revalidatePath("/business/services");
  return { ok: true, id: serviceId };
}

export async function archiveService(id: string) {
  const { business, supabase } = await requireBusiness("manage");
  await supabase.from("services").update({ is_active: false }).eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/services");
}

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("manage");
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Category name is required" };
  const id = String(form.get("id") ?? "");
  const { error } = id
    ? await supabase.from("service_categories").update({ name }).eq("id", id).eq("business_id", business.id)
    : await supabase.from("service_categories").insert({ name, business_id: business.id, sort_order: 99 });
  if (error) return { error: error.message };
  revalidatePath("/business/services");
  return { ok: true };
}

export async function deleteCategory(id: string) {
  const { business, supabase } = await requireBusiness("manage");
  await supabase.from("service_categories").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/services");
}

// ------------------------------------------------------------------ team

export async function saveStaff(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("manage");
  const raw = formObject(form);
  const parsed = staffSchema.safeParse(raw);
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const hours: { weekday: number; start_time: string; end_time: string }[] = [];
  for (let d = 0; d < 7; d++) {
    if (raw[`day_${d}_on`] !== "on") continue;
    const start = raw[`day_${d}_start`];
    const end = raw[`day_${d}_end`];
    if (!start || !end || end <= start) return { error: "Each working day needs an end time after its start time." };
    hours.push({ weekday: d, start_time: start, end_time: end });
  }

  const row = { ...emptyToNull(parsed.data), business_id: business.id };
  const res = raw.id
    ? await supabase.from("staff").update(row).eq("id", raw.id).eq("business_id", business.id).select("id").single()
    : await supabase.from("staff").insert(row).select("id").single();
  if (res.error) return { error: staffError(res.error.message) };
  const staffId = res.data.id as string;

  // Commission is a separate write so a salon that has not applied the latest migration can still save its team.
  if (raw.commission_percent !== undefined) {
    const pct = Number(raw.commission_percent === "" ? 0 : raw.commission_percent);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { error: "Commission must be between 0 and 100." };
    const { error: pctError } = await supabase.from("staff").update({ commission_percent: pct }).eq("id", staffId).eq("business_id", business.id);
    if (pctError && pctError.code !== "42703" && pctError.code !== "PGRST204") return { error: pctError.message };
  }

  await supabase.from("staff_hours").delete().eq("staff_id", staffId);
  if (hours.length) await supabase.from("staff_hours").insert(hours.map((h) => ({ ...h, staff_id: staffId, business_id: business.id })));

  const serviceIds = form.getAll("service_ids").map(String);
  await supabase.from("staff_services").delete().eq("staff_id", staffId);
  if (serviceIds.length) {
    await supabase.from("staff_services").insert(serviceIds.map((service_id) => ({ staff_id: staffId, service_id, business_id: business.id })));
  }
  revalidatePath("/business/team");
  return { ok: true, id: staffId };
}

/** Turns the database's plan-limit error into advice; other errors pass through. */
function staffError(message: string) {
  return message.includes("STAFF_LIMIT") ? "Your plan’s staff limit is reached. Deactivate someone, or upgrade from Billing." : message;
}

export async function setStaffActive(id: string, active: boolean): Promise<{ error?: string }> {
  const { business, supabase } = await requireBusiness("manage");
  const { error } = await supabase.from("staff").update({ is_active: active }).eq("id", id).eq("business_id", business.id);
  if (error) return { error: staffError(error.message) };
  revalidatePath("/business/team");
  return {};
}

export async function addTimeOff(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("manage");
  const staff_id = String(form.get("staff_id"));
  const date = String(form.get("date"));
  const endDate = String(form.get("end_date") || date);
  const allDay = form.get("all_day") === "on";
  const starts = istToDate(date, allDay ? "00:00" : String(form.get("start") || "00:00"));
  const ends = allDay ? istToDate(endDate, "23:59") : istToDate(endDate, String(form.get("end") || "23:59"));
  if (ends <= starts) return { error: "End must be after start" };
  const { error } = await supabase.from("time_off").insert({
    staff_id,
    business_id: business.id,
    starts_at: starts.toISOString(),
    ends_at: ends.toISOString(),
    reason: String(form.get("reason") || "") || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/business/team");
  return { ok: true };
}

export async function deleteTimeOff(id: string) {
  const { business, supabase } = await requireBusiness("manage");
  await supabase.from("time_off").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/team");
}

// ------------------------------------------------------------------ clients

export async function saveClient(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("operate");
  const raw = formObject(form);
  const parsed = clientSchema.safeParse(raw);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const row: Record<string, unknown> = { ...emptyToNull(parsed.data), business_id: business.id };
  // The birthday column exists only after the win-back migration, so it is sent only when there is something to save,
  // or when the form knows the column is there and the birthday is being cleared.
  // Tags exist only after the client-tags migration; the form says so with tags_supported.
  if (raw.tags_supported === "1") row.tags = normalizeTags(form.getAll("tags"));
  const birthday = String(raw.birthday ?? "").trim();
  if (birthday) {
    if (!isValidBirthday(birthday, istDateString())) return { error: "Enter a valid birthday (a past date)." };
    row.birthday = birthday;
  } else if (raw.birthday_supported === "1") {
    row.birthday = null;
  }
  const res = raw.id
    ? await supabase.from("clients").update(row).eq("id", raw.id).eq("business_id", business.id).select("id").single()
    : await supabase.from("clients").insert(row).select("id").single();
  if (res.error) return { error: res.error.message };
  revalidatePath("/business/clients");
  return { ok: true, id: res.data.id };
}

// ------------------------------------------------------------------ appointments

export async function createAppointment(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("operate");
  const raw = formObject(form);

  let clientId = raw.client_id;
  if (!clientId) {
    const parsed = clientSchema.safeParse({ full_name: raw.new_client_name, phone: raw.new_client_phone });
    if (!parsed.success) return { error: "Choose a client or enter a new client's name." };
    const { data, error } = await supabase
      .from("clients")
      .insert({ ...emptyToNull(parsed.data), business_id: business.id })
      .select("id")
      .single();
    if (error) return { error: error.message };
    clientId = data.id;
  }

  const { data: service } = await supabase
    .from("services")
    .select("duration_min, buffer_min, price")
    .eq("id", raw.service_id)
    .eq("business_id", business.id)
    .single();
  if (!service) return { error: "Choose a service" };
  if (!raw.staff_id || !raw.date || !raw.time) return { error: "Choose a team member, date and time" };

  const starts = istToDate(raw.date, raw.time);
  const ends = new Date(starts.getTime() + service.duration_min * 60_000);
  const blocked = new Date(ends.getTime() + service.buffer_min * 60_000);
  const { error } = await supabase.from("appointments").insert({
    business_id: business.id,
    client_id: clientId,
    staff_id: raw.staff_id,
    service_id: raw.service_id,
    starts_at: starts.toISOString(),
    ends_at: ends.toISOString(),
    blocked_until: blocked.toISOString(),
    status: "confirmed",
    source: raw.source === "phone" ? "phone" : "walk_in",
    price: raw.price ? Number(raw.price) : service.price,
    notes: raw.notes || null,
  });
  if (error) return { error: error.code === OVERLAP ? "That team member already has an appointment at this time." : error.message };
  revalidatePath("/business/calendar");
  return { ok: true };
}

export async function updateAppointment(
  id: string,
  patch: { status?: AppointmentStatus; paid?: boolean; payment_method?: string | null },
): Promise<FormState> {
  const { business, supabase } = await requireBusiness("operate");
  const { error } = await supabase.from("appointments").update(patch).eq("id", id).eq("business_id", business.id);
  if (error) return { error: error.code === OVERLAP ? "That slot is now taken by another appointment." : error.message };
  if (patch.status === "cancelled") await processPendingRefunds(id).catch((e) => console.error("refund failed", e));
  revalidatePath("/business/calendar");
  revalidatePath("/business/clients");
  return { ok: true };
}

/** Front desk: pays a customer's booking with one session of a package they bought here. */
export async function redeemPackageSession(appointmentId: string): Promise<FormState> {
  const { business, supabase } = await requireBusiness("operate");
  const db = createServiceClient();
  const { data: appt } = await db
    .from("appointments")
    .select("customer_id, service_id, starts_at")
    .eq("id", appointmentId)
    .eq("business_id", business.id)
    .maybeSingle();
  if (!appt?.customer_id) return { error: "This customer has no Glamora account, so there is no package to use." };
  // Soonest-expiring active package for this service. The database repeats every check below.
  const { data: purchases } = await db
    .from("package_purchases")
    .select("id, sessions_total, sessions_used, expires_at")
    .eq("business_id", business.id)
    .eq("user_id", appt.customer_id)
    .eq("kind", "sessions")
    .eq("service_id", appt.service_id)
    .gte("expires_at", appt.starts_at)
    .order("expires_at");
  const usable = (purchases ?? []).find((p) => p.sessions_used < p.sessions_total);
  if (!usable) return { error: "No package with sessions left for this service." };
  const { error } = await supabase.rpc("redeem_package_session_for_salon", { p_appointment_id: appointmentId, p_purchase_id: usable.id });
  if (error) return { error: error.message };
  revalidatePath("/business/calendar");
  return { ok: true };
}

export async function rescheduleAppointment(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("operate");
  const id = String(form.get("id"));
  const { data: appt } = await supabase
    .from("appointments")
    .select("starts_at, ends_at, blocked_until")
    .eq("id", id)
    .eq("business_id", business.id)
    .single();
  if (!appt) return { error: "Appointment not found" };
  const starts = istToDate(String(form.get("date")), String(form.get("time")));
  const shift = starts.getTime() - new Date(appt.starts_at).getTime();
  const { error } = await supabase
    .from("appointments")
    .update({
      starts_at: starts.toISOString(),
      ends_at: new Date(new Date(appt.ends_at).getTime() + shift).toISOString(),
      blocked_until: new Date(new Date(appt.blocked_until).getTime() + shift).toISOString(),
      staff_id: String(form.get("staff_id")),
    })
    .eq("id", id)
    .eq("business_id", business.id);
  if (error) return { error: error.code === OVERLAP ? "That team member already has an appointment at this time." : error.message };
  revalidatePath("/business/calendar");
  return { ok: true };
}
