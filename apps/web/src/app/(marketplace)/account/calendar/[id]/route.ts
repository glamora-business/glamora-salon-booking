import { buildIcs } from "@app/core";
import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/config/site";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Calendar file (.ics) for one of the signed-in customer's own appointments. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getUser();
  if (!user || !UUID.test(id)) return new NextResponse("Not found", { status: 404 });

  // Row Level Security already limits this to the customer's own bookings; the filter keeps it explicit.
  const { data: a } = await (await createClient())
    .from("appointments")
    .select("id, starts_at, ends_at, status, business:businesses(name, address, area, city), service:services(name)")
    .eq("id", id)
    .eq("customer_id", user.id)
    .maybeSingle();
  if (!a || a.status === "cancelled") return new NextResponse("Not found", { status: 404 });

  const business = a.business as unknown as { name: string; address: string | null; area: string | null; city: string } | null;
  const service = a.service as unknown as { name: string } | null;
  const ics = buildIcs({
    uid: a.id,
    title: `${service?.name ?? "Appointment"} at ${business?.name ?? site.name}`,
    startsAt: a.starts_at,
    endsAt: a.ends_at,
    location: business ? [business.address, business.area, business.city].filter(Boolean).join(", ") : null,
    description: `Booked on ${site.name}.`,
  });
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="glamora-appointment.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
