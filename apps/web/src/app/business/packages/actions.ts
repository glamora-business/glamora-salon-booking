"use server";

import { packageSchema } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

const blank = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? v : undefined);

export async function createPackage(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("manage");
  const parsed = packageSchema.safeParse({
    kind: form.get("kind"),
    name: form.get("name") ?? "",
    description: blank(form.get("description")),
    price: form.get("price"),
    validity_days: form.get("validity_days"),
    service_id: form.get("service_id") || undefined,
    sessions: form.get("sessions") || undefined,
    discount_percent: form.get("discount_percent") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const p = parsed.data;
  const { error } = await supabase.from("packages").insert({
    business_id: business.id,
    kind: p.kind,
    name: p.name,
    description: p.description ?? null,
    price: p.price,
    validity_days: p.validity_days,
    service_id: p.kind === "sessions" ? p.service_id : null,
    sessions: p.kind === "sessions" ? p.sessions : null,
    discount_percent: p.kind === "membership" ? p.discount_percent : null,
  });
  if (error) return { error: error.message };
  revalidatePath("/business/packages");
  return { ok: true };
}

/** Stops (or restarts) selling a package. People who already bought it keep it. */
export async function setPackageActive(id: string, active: boolean) {
  const { supabase } = await requireBusiness("manage");
  await supabase.from("packages").update({ is_active: active }).eq("id", id);
  revalidatePath("/business/packages");
}
