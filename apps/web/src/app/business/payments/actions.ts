"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

const schema = z.object({
  payment_mode: z.enum(["none", "deposit", "full"]),
  deposit_percent: z.coerce.number().int().min(10, "Deposit must be at least 10%").max(100, "Deposit cannot be more than 100%"),
});

export async function savePaymentSettings(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("owner", "payments");
  const parsed = schema.safeParse({ payment_mode: form.get("payment_mode"), deposit_percent: form.get("deposit_percent") || 30 });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { error } = await supabase.from("businesses").update(parsed.data).eq("id", business.id);
  if (error) return { error: error.message };
  revalidatePath("/business/payments");
  revalidatePath(`/s/${business.slug}`);
  return { ok: true };
}
