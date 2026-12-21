import { formatDateTime } from "@app/core";
import { CalendarCheck } from "lucide-react";
import { ButtonLink, Card, Container } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

/** "Your next appointment" for a signed-in customer. Renders nothing for visitors, and never breaks the page it sits on. */
export async function NextBookingCard() {
  if (!isSupabaseConfigured()) return null;
  try {
    const user = await getUser();
    if (!user) return null;
    const supabase = await createClient();
    const { data } = await supabase
      .from("appointments")
      .select("id, starts_at, service:services(name), business:businesses(name, slug)")
      .eq("customer_id", user.id)
      .in("status", ["booked", "confirmed"])
      .gte("starts_at", new Date().toISOString())
      .order("starts_at")
      .limit(1)
      .maybeSingle();
    if (!data) return null;
    const a = data as unknown as { id: string; starts_at: string; service: { name: string } | null; business: { name: string; slug: string } | null };
    const t = await getT();
    return (
      <Container size="wide" className="pt-4">
        <Card className="flex flex-wrap items-center justify-between gap-3 border-brand-200 bg-brand-50/60 p-3.5 sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
              <CalendarCheck className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{t("home.nextBooking")}</p>
              <p className="truncate font-semibold">
                {a.service?.name} · {a.business?.name}
              </p>
              <p className="text-sm text-neutral-600">{formatDateTime(a.starts_at)}</p>
            </div>
          </div>
          <ButtonLink href="/account" size="sm" variant="outline">
            {t("home.viewBooking")}
          </ButtonLink>
        </Card>
      </Container>
    );
  } catch {
    return null;
  }
}
