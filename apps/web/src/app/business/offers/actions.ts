"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,20}$/, "Code must be 3-20 letters, numbers, - or _"),
    type: z.enum(["percent", "flat"]),
    value: z.coerce.number().positive("Enter a discount greater than 0"),
    min_spend: z.coerce.number().min(0).default(0),
    max_discount: z.coerce.number().positive().optional(),
    expires_at: z.string().optional(),
    max_uses: z.coerce.number().int().positive().optional(),
    first_booking_only: z.boolean().default(false),
    auto_apply: z.boolean().default(false),
    description: z.string().trim().max(120).optional(),
  })
  .refine((c) => c.type !== "percent" || c.value <= 100, { message: "A percentage cannot be more than 100", path: ["value"] });

const blank = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? v : undefined);

export async function createCoupon(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("owner", "offers");
  const parsed = couponSchema.safeParse({
    code: form.get("code") ?? "",
    type: form.get("type"),
    value: form.get("value"),
    min_spend: blank(form.get("min_spend")),
    max_discount: blank(form.get("max_discount")),
    expires_at: blank(form.get("expires_at")),
    max_uses: blank(form.get("max_uses")),
    first_booking_only: form.get("first_booking_only") === "on",
    auto_apply: form.get("auto_apply") === "on",
    description: blank(form.get("description")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const c = parsed.data;

  const { error } = await supabase.from("coupons").insert({
    business_id: business.id,
    code: c.code,
    type: c.type,
    value: c.value,
    min_spend: c.min_spend,
    max_discount: c.type === "percent" ? (c.max_discount ?? null) : null,
    // Expire at the end of the chosen day, India time.
    expires_at: c.expires_at ? new Date(`${c.expires_at}T23:59:59+05:30`).toISOString() : null,
    max_uses: c.max_uses ?? null,
    first_booking_only: c.first_booking_only,
    auto_apply: c.auto_apply,
    description: c.description ?? null,
  });
  if (error) return { error: error.code === "23505" ? "You already have an offer with that code." : error.message };
  revalidatePath("/business/offers");
  return { ok: true };
}

export async function setCouponActive(id: string, active: boolean) {
  const { supabase } = await requireBusiness("owner", "offers");
  await supabase.from("coupons").update({ is_active: active }).eq("id", id);
  revalidatePath("/business/offers");
}

export async function deleteCoupon(id: string) {
  const { supabase } = await requireBusiness("owner", "offers");
  await supabase.from("coupons").delete().eq("id", id);
  revalidatePath("/business/offers");
}
