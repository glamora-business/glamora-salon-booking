"use server";

import { buildDemoAppointments, DEMO_CLIENTS, DEMO_SERVICES, DEMO_STAFF, DEMO_SUFFIX, istDateString } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

type Supabase = Awaited<ReturnType<typeof requireBusiness>>["supabase"];

/** Deletes only rows marked as demo. Refuses if a real booking depends on a demo item (it would be lost). */
async function removeDemo(supabase: Supabase, businessId: string): Promise<string | null> {
  const [demoStaff, demoServices, demoClients] = await Promise.all([
    supabase.from("staff").select("id").eq("business_id", businessId).eq("is_demo", true),
    supabase.from("services").select("id").eq("business_id", businessId).eq("is_demo", true),
    supabase.from("clients").select("id").eq("business_id", businessId).eq("is_demo", true),
  ]);
  const ids = (r: { data: { id: string }[] | null }) => (r.data ?? []).map((x) => x.id);
  const staffIds = ids(demoStaff);
  const serviceIds = ids(demoServices);
  const clientIds = ids(demoClients);

  for (const [col, list] of [["staff_id", staffIds], ["service_id", serviceIds], ["client_id", clientIds]] as const) {
    if (!list.length) continue;
    const { count } = await supabase.from("appointments").select("id", { count: "exact", head: true }).eq("business_id", businessId).eq("is_demo", false).in(col, list);
    if (count) return "Some real bookings use sample items. Move or cancel them first, then remove the sample data.";
  }

  const steps = [
    supabase.from("appointments").delete().eq("business_id", businessId).eq("is_demo", true),
    supabase.from("clients").delete().eq("business_id", businessId).eq("is_demo", true),
    supabase.from("staff").delete().eq("business_id", businessId).eq("is_demo", true),
    supabase.from("services").delete().eq("business_id", businessId).eq("is_demo", true),
  ];
  // Order matters: bookings first, then the people and services they pointed to.
  for (const step of steps) {
    const { error } = await step;
    if (error) return "Could not remove all the sample data. Please try again.";
  }
  return null;
}

export async function addDemoData(): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const bid = business.id;
  const { count } = await supabase.from("clients").select("id", { count: "exact", head: true }).eq("business_id", bid).eq("is_demo", true);
  if (count) return { error: "Sample data is already added." };

  const fail = async (msg: string): Promise<FormState> => {
    await removeDemo(supabase, bid);
    return { error: msg };
  };

  const svc = await supabase
    .from("services")
    .insert(DEMO_SERVICES.map((s) => ({ business_id: bid, name: s.name + DEMO_SUFFIX, duration_min: s.duration_min, price: s.price, online_booking: false, is_demo: true })))
    .select("id, name");
  if (svc.error || !svc.data) return fail("Could not add the sample data. Please try again.");
  const serviceId = (key: string) => svc.data.find((r) => r.name === DEMO_SERVICES.find((s) => s.key === key)!.name + DEMO_SUFFIX)!.id as string;

  const stf = await supabase
    .from("staff")
    .insert(DEMO_STAFF.map((s, i) => ({ business_id: bid, name: s.name + DEMO_SUFFIX, title: s.title, color: s.color, sort_order: 90 + i, is_demo: true })))
    .select("id, name");
  if (stf.error || !stf.data) return fail("Could not add the sample data. Please try again.");
  const staffId = (i: number) => stf.data.find((r) => r.name === DEMO_STAFF[i].name + DEMO_SUFFIX)!.id as string;

  const hours = DEMO_STAFF.flatMap((_, i) => [1, 2, 3, 4, 5, 6].map((weekday) => ({ business_id: bid, staff_id: staffId(i), weekday, start_time: "10:00", end_time: "19:00" })));
  const links = DEMO_STAFF.flatMap((_, i) => DEMO_SERVICES.map((s) => ({ business_id: bid, staff_id: staffId(i), service_id: serviceId(s.key) })));
  const cli = await supabase.from("clients").insert(DEMO_CLIENTS.map((n) => ({ business_id: bid, full_name: n + DEMO_SUFFIX, is_demo: true }))).select("id, full_name");
  if (cli.error || !cli.data) return fail("Could not add the sample data. Please try again.");
  const clientId = (i: number) => cli.data.find((r) => r.full_name === DEMO_CLIENTS[i] + DEMO_SUFFIX)!.id as string;

  const [h, l] = await Promise.all([supabase.from("staff_hours").insert(hours), supabase.from("staff_services").insert(links)]);
  if (h.error || l.error) return fail("Could not add the sample data. Please try again.");

  const appts = buildDemoAppointments(istDateString()).map((a) => ({
    business_id: bid,
    client_id: clientId(a.clientIndex),
    staff_id: staffId(a.staffIndex),
    service_id: serviceId(a.serviceKey),
    starts_at: a.starts_at,
    ends_at: a.ends_at,
    blocked_until: a.ends_at,
    status: a.status,
    source: a.source,
    price: a.price,
    paid: a.paid,
    payment_method: a.payment_method,
    is_demo: true,
  }));
  const ap = await supabase.from("appointments").insert(appts);
  if (ap.error) return fail("Could not add the sample bookings. Please try again.");

  revalidatePath("/business", "layout");
  return { ok: true };
}

export async function removeDemoData(): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const error = await removeDemo(supabase, business.id);
  if (error) return { error };
  revalidatePath("/business", "layout");
  return { ok: true };
}
