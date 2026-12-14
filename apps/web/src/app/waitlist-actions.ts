"use server";

import { addDays, istDateString } from "@app/core";
import { revalidatePath } from "next/cache";
import { getUser, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const validDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= istDateString() && d <= addDays(istDateString(), 30);

export async function waitlistStatus(serviceId: string, date: string): Promise<boolean> {
  const user = await getUser();
  if (!user || !validDate(date)) return false;
  const { data } = await (await createClient()).from("waitlist").select("id").eq("user_id", user.id).eq("service_id", serviceId).eq("wanted_date", date).maybeSingle();
  return !!data;
}

export async function joinWaitlist(businessId: string, serviceId: string, date: string): Promise<{ error?: string }> {
  const user = await requireUser("/account");
  if (!validDate(date)) return { error: "Please pick a day in the next 30 days." };
  const { error } = await (await createClient())
    .from("waitlist")
    .upsert({ user_id: user.id, business_id: businessId, service_id: serviceId, wanted_date: date }, { onConflict: "user_id,service_id,wanted_date", ignoreDuplicates: true });
  if (error) return { error: error.message.includes("10 waitlists") ? error.message : "Could not join the waitlist. Please try again." };
  revalidatePath("/account");
  return {};
}

export async function leaveWaitlist(id: string): Promise<{ error?: string }> {
  const user = await requireUser("/account");
  const { error } = await (await createClient()).from("waitlist").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { error: "Could not update the waitlist. Please try again." };
  revalidatePath("/account");
  return {};
}
