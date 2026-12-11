import { NextResponse, type NextRequest } from "next/server";
import { processPendingRefunds } from "@/lib/refunds";
import { createServiceClient } from "@/lib/supabase/server";

// Vercel Cron: retries refunds that failed the first time and frees slots held by abandoned checkouts.
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const released = await createServiceClient().rpc("release_expired_holds");
  const result = await processPendingRefunds();
  return NextResponse.json({ ...result, releasedHolds: released.data ?? 0 });
}
