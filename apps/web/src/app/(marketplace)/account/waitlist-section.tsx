import { formatDay } from "@app/core";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LeaveWaitlistButton } from "./leave-waitlist-button";

type Row = {
  id: string;
  wanted_date: string;
  notified_at: string | null;
  service_id: string;
  business: { name: string; slug: string } | null;
  service: { name: string } | null;
};

/** The customer's open waitlist entries. Renders nothing when there are none or the feature is not set up yet. */
export async function WaitlistSection() {
  const user = await requireUser();
  const t = await getT();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const { data, error } = await (await createClient())
    .from("waitlist")
    .select("id, wanted_date, notified_at, service_id, business:businesses(name, slug), service:services(name)")
    .eq("user_id", user.id)
    .gte("wanted_date", today)
    .order("wanted_date");
  const rows = (error ? [] : ((data ?? []) as unknown as Row[])).filter((r) => r.business);
  if (!rows.length) return null;
  return (
    <section>
      <h2 className="mb-4 mt-10 text-lg font-semibold">{t("waitlist.title")}</h2>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="min-w-0">
              <p className="font-semibold">{r.business!.name}</p>
              <p className="text-sm text-neutral-600">
                {r.service?.name} · {formatDay(r.wanted_date, { weekday: "short", day: "numeric", month: "short" })}
              </p>
              {r.notified_at && <p className="mt-1 text-sm font-medium text-emerald-700">{t("waitlist.opened")}</p>}
            </div>
            <div className="flex gap-2">
              {r.notified_at && (
                <Link href={`/s/${r.business!.slug}/book?service=${r.service_id}&date=${r.wanted_date}`} className="inline-flex h-10 items-center rounded-full bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 sm:h-8">
                  {t("waitlist.bookNow")}
                </Link>
              )}
              <LeaveWaitlistButton id={r.id} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
