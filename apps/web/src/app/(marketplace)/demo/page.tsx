import { buildDemoAppointments, DEMO_CLIENTS, DEMO_SERVICES, DEMO_STAFF, addDays, istDateString, summarizeDay } from "@app/core";
import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import { DemoDashboard, type DemoAppt } from "./demo-dashboard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("demo.metaTitle"), description: t("demo.metaText"), alternates: { canonical: "/demo" } };
}

/**
 * A tour of the salon dashboard with made-up data. It never reads or writes the database: everything is built from the
 * sample data in @app/core, and the few interactions only change what is on the visitor's own screen.
 */
export default function DemoPage() {
  const today = istDateString();
  const all = buildDemoAppointments(today);
  const appts: DemoAppt[] = all.map((a, i) => ({
    id: `demo-${i}`,
    starts_at: a.starts_at,
    ends_at: a.ends_at,
    status: a.status,
    price: a.price,
    paid: a.paid,
    method: a.payment_method,
    service: DEMO_SERVICES.find((s) => s.key === a.serviceKey)!.name,
    staff: DEMO_STAFF[a.staffIndex].name,
    staffColor: DEMO_STAFF[a.staffIndex].color,
    client: DEMO_CLIENTS[a.clientIndex],
  }));
  const dayOf = (iso: string) => istDateString(new Date(iso));
  const todays = appts.filter((a) => dayOf(a.starts_at) === today);
  const week = appts.filter((a) => dayOf(a.starts_at) >= addDays(today, -6) && dayOf(a.starts_at) <= today);
  const money = summarizeDay(week.map((a) => ({ status: a.status, paid: a.paid, price: a.price, payment_method: a.method })), []);
  const clients = DEMO_CLIENTS.map((name) => {
    const mine = appts.filter((a) => a.client === name && a.status === "completed");
    return { name, visits: mine.length, spent: mine.reduce((s, a) => s + a.price, 0), last: mine.map((a) => a.starts_at).sort().at(-1) ?? null };
  });
  return <DemoDashboard today={todays} clients={clients} salesByMethod={money.byMethod} totalWeek={money.totalCollected} />;
}
