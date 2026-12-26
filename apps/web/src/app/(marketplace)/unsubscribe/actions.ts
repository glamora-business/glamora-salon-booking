"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

export async function unsubscribe(_: { ok?: boolean; error?: string } | undefined, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const clientId = verifyUnsubscribeToken(String(form.get("token") ?? ""));
  if (!clientId) return { error: "This link is not valid." };
  const { error } = await createServiceClient().from("clients").update({ marketing_opt_out: true }).eq("id", clientId);
  if (error) return { error: "We could not save this. Please try again." };
  return { ok: true };
}
