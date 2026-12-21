import { getSalonBySlug } from "@app/db";
import { notFound } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isPaymentsConfigured } from "@/lib/razorpay";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { BookingFlow } from "./booking-flow";

export const metadata = { title: "Book an appointment" };

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; staff?: string; date?: string; time?: string }>;
}) {
  const { slug } = await params;
  if (!isSupabaseConfigured()) notFound();
  const salon = await getSalonBySlug(await createClient(), slug);
  if (!salon) notFound();
  const user = await getUser();
  const initial = await searchParams;

  return (
    <BookingFlow
      business={{ id: salon.business.id, name: salon.business.name, slug: salon.business.slug, area: salon.business.area, city: salon.business.city, cover_url: salon.business.cover_url }}
      services={salon.services.filter((s) => s.online_booking)}
      categories={salon.categories}
      staff={salon.staff}
      staffServices={salon.staffServices}
      payment={salon.business.payment_mode !== "none" && isPaymentsConfigured() ? { mode: salon.business.payment_mode, depositPercent: salon.business.deposit_percent } : null}
      allowMultiple={salon.business.payment_mode === "none"}
      isLoggedIn={Boolean(user)}
      initial={initial}
    />
  );
}
