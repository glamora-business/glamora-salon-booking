"use server";

import { istDateString } from "@app/core";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBusiness } from "@/lib/auth";

export type ClosureState = { error?: string; ok?: boolean; message?: string } | undefined;

const schema = z.object({
  starts_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the first day"),
  ends_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the last day"),
  reason: z.string().trim().max(80, "Keep the reason under 80 characters").optional(),
});

export async function addClosure(_: ClosureState, form: FormData): Promise<ClosureState> {
  const { business, supabase } = await requireBusiness("manage");
  const reason = String(form.get("reason") ?? "");
  const parsed = schema.safeParse({ starts_on: form.get("starts_on"), ends_on: form.get("ends_on") || form.get("starts_on"), reason: reason || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const c = parsed.data;
  if (c.ends_on < c.starts_on) return { error: "The last day must be on or after the first day." };
  if (c.ends_on < istDateString()) return { error: "Choose dates that are not in the past." };

  const { data, error } = await supabase.rpc("close_salon", {
    p_business_id: business.id,
    p_starts_on: c.starts_on,
    p_ends_on: c.ends_on,
    p_reason: c.reason ?? null,
  });
  if (error) return { error: error.message };
  const affected = Number((data as { affected_bookings: number }[] | null)?.[0]?.affected_bookings ?? 0);
  revalidatePath("/business/closures");
  revalidatePath(`/s/${business.slug}`);
  return {
    ok: true,
    message: affected
      ? `Salon closed. ${affected} existing booking${affected === 1 ? "" : "s"} fall on these days: please contact those clients to reschedule.`
      : "Salon closed for these days. No slots will be offered.",
  };
}

export async function removeClosure(id: string) {
  const { business, supabase } = await requireBusiness("manage");
  await supabase.from("business_closures").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/closures");
  revalidatePath(`/s/${business.slug}`);
}
