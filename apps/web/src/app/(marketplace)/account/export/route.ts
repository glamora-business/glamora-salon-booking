import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Signed-in download of the customer's own data. RLS limits every query to their rows; each is also filtered by user id. */
export async function GET() {
  const user = await requireUser("/account/profile");
  const supabase = await createClient();
  const [profile, appointments, reviews, favourites] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("appointments")
      .select("id, starts_at, ends_at, status, price, paid, payment_method, notes, created_at, services(name), businesses(name)")
      .eq("customer_id", user.id)
      .order("starts_at", { ascending: false }),
    supabase.from("reviews").select("*").eq("customer_id", user.id),
    supabase.from("favourites").select("business_id, created_at, businesses(name)").eq("user_id", user.id),
  ]);
  const body = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, created_at: user.created_at },
    profile: profile.data ?? null,
    bookings: appointments.data ?? [],
    reviews: reviews.data ?? [],
    saved_salons: favourites.data ?? [],
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="glamora-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
