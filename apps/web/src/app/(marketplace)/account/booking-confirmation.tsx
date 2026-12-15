import { directionsUrl, formatDateTime, googleCalendarUrl } from "@app/core";
import { CalendarPlus, Download, MapPin, PartyPopper } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { ShareButton } from "./share-button";

type Row = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  business: { name: string; slug: string; address: string | null; area: string | null; city: string; latitude: number | null; longitude: number | null } | null;
  service: { name: string } | null;
};

/** Shown right after a booking: what was booked and the next useful actions. Renders nothing for an unknown id. */
export async function BookingConfirmation({ appointmentId, userId }: { appointmentId: string; userId: string }) {
  const { data } = await (await createClient())
    .from("appointments")
    .select("id, starts_at, ends_at, status, business:businesses(name, slug, address, area, city, latitude, longitude), service:services(name)")
    .eq("id", appointmentId)
    .eq("customer_id", userId)
    .maybeSingle();
  const a = data as unknown as Row | null;
  if (!a || !a.business || a.status === "cancelled") return null;

  const t = await getT();
  const b = a.business;
  const place = [b.address, b.area, b.city].filter(Boolean).join(", ");
  const when = formatDateTime(a.starts_at);
  const service = a.service?.name ?? "";
  const event = {
    uid: a.id,
    title: `${service} at ${b.name}`.trim(),
    startsAt: a.starts_at,
    endsAt: a.ends_at,
    location: place,
    description: `Booked on ${site.name}.`,
  };
  const directions = directionsUrl({ lat: b.latitude, lng: b.longitude, query: place ? `${b.name}, ${place}` : b.name });

  return (
    <section aria-labelledby="confirm-title" className="mt-4 rounded-2xl border border-green-200 bg-green-50 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-100 text-green-700">
          <PartyPopper className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="confirm-title" className="font-semibold text-green-900">
            {t("confirm.title")}
          </h2>
          <p className="mt-0.5 text-sm text-green-900/80">
            {service} · {b.name}
          </p>
          <p className="text-sm text-green-900/80">{when}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" variant="outline" size="sm">
          <CalendarPlus className="h-4 w-4" aria-hidden /> {t("confirm.addGoogle")}
        </ButtonLink>
        <ButtonLink href={`/account/calendar/${a.id}`} variant="outline" size="sm">
          <Download className="h-4 w-4" aria-hidden /> {t("confirm.addIcs")}
        </ButtonLink>
        {directions && (
          <ButtonLink href={directions} target="_blank" rel="noopener noreferrer" variant="outline" size="sm">
            <MapPin className="h-4 w-4" aria-hidden /> {t("confirm.directions")}
          </ButtonLink>
        )}
        <ShareButton text={t("confirm.shareText", { service, salon: b.name, when })} url={`${site.url}/s/${b.slug}`} />
      </div>
    </section>
  );
}
