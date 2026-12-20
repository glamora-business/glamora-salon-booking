"use server";

import { MAX_IMPORT_BYTES, mapClientRows, parseCsv, type SkippedRow } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";

export type ImportState =
  | { error?: string; preview?: { toAdd: number; skipped: SkippedRow[]; sample: string[] }; added?: number; skippedCount?: number }
  | undefined;

/** Phones and emails the salon already has, read page by page (the API returns at most 1000 rows at a time). */
async function existingContacts(supabase: Awaited<ReturnType<typeof requireBusiness>>["supabase"], businessId: string) {
  const phones: string[] = [];
  const emails: string[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    const { data, error } = await supabase.from("clients").select("phone, email").eq("business_id", businessId).range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const c of data ?? []) {
      if (c.phone) phones.push(c.phone as string);
      if (c.email) emails.push(c.email as string);
    }
    if (!data || data.length < 1000) break;
  }
  return { phones, emails };
}

/** Step 1 (commit unset) shows what would happen. Step 2 (commit=1) adds the clients. Both read the same CSV text. */
export async function importClients(_: ImportState, form: FormData): Promise<ImportState> {
  const { business, supabase } = await requireBusiness("operate");
  const text = String(form.get("csv") ?? "");
  if (!text.trim()) return { error: "Choose a CSV file first." };
  if (text.length > MAX_IMPORT_BYTES) return { error: "That file is too large. Please split it into smaller files." };

  let result;
  try {
    result = mapClientRows(parseCsv(text), await existingContacts(supabase, business.id));
  } catch {
    return { error: "Could not read your current clients. Please try again." };
  }
  if (result.error) return { error: result.error };
  if (result.valid.length === 0) return { error: "No new clients to add.", preview: { toAdd: 0, skipped: result.skipped.slice(0, 50), sample: [] } };

  if (form.get("commit") !== "1") {
    return { preview: { toAdd: result.valid.length, skipped: result.skipped.slice(0, 50), sample: result.valid.slice(0, 5).map((c) => [c.full_name, c.phone, c.email].filter(Boolean).join(" · ")) } };
  }

  let added = 0;
  for (let i = 0; i < result.valid.length; i += 500) {
    const batch = result.valid.slice(i, i + 500).map((c) => ({ ...c, business_id: business.id }));
    const { error } = await supabase.from("clients").insert(batch);
    if (error) return { error: `Added ${added} clients, then something went wrong. Check your list and import the rest again.` };
    added += batch.length;
  }
  revalidatePath("/business/clients");
  return { added, skippedCount: result.skipped.length };
}
