"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

const schema = z.object({
  legal_name: z.string().trim().max(120).optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Enter a valid 15-character GSTIN")
    .optional(),
  gst_rate: z.coerce.number().refine((v) => [0, 5, 12, 18, 28].includes(v), "Choose a GST rate"),
});

export async function saveTaxSettings(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness();
  const blank = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" && v.trim() ? v : undefined;
  };
  const parsed = schema.safeParse({ legal_name: blank("legal_name"), gstin: blank("gstin"), gst_rate: form.get("gst_rate") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const { error } = await supabase
    .from("businesses")
    .update({ legal_name: parsed.data.legal_name ?? null, gstin: parsed.data.gstin ?? null, gst_rate: parsed.data.gst_rate })
    .eq("id", business.id);
  if (error) return { error: error.message };
  revalidatePath("/business/settings");
  return { ok: true };
}
