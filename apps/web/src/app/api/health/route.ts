import { NextResponse } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Uptime probe: 200 when the app can reach its database, 503 otherwise. Never exposes error details. */
export async function GET() {
  let db = false;
  if (isSupabaseConfigured()) {
    try {
      const { error } = await (await createClient()).from("businesses").select("id", { head: true, count: "exact" }).limit(1);
      db = !error;
    } catch {
      db = false;
    }
  }
  return NextResponse.json({ ok: db, db }, { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
