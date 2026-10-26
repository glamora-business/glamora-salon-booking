import { addDays, istDateString, istToDate, startOfWeek, type Client, type Service, type Staff, type StaffHours, type TimeOff } from "@app/core";
import { getAppointmentsBetween } from "@app/db";
import { requireBusiness } from "@/lib/auth";
import { CalendarView } from "./calendar-view";

export const metadata = { title: "Calendar" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string; view?: string }> }) {
  const { business, supabase } = await requireBusiness();
  const sp = await searchParams;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date! : istDateString();
  const view = sp.view === "week" ? "week" : "day";
  const from = view === "week" ? startOfWeek(date) : date;
  const to = addDays(from, view === "week" ? 7 : 1);

  const [appointments, staff, hours, services, clients, timeOff] = await Promise.all([
    getAppointmentsBetween(supabase, business.id, istToDate(from, "00:00").toISOString(), istToDate(to, "00:00").toISOString()),
    supabase.from("staff").select("*").eq("business_id", business.id).eq("is_active", true).order("sort_order"),
    supabase.from("staff_hours").select("*").eq("business_id", business.id),
    supabase.from("services").select("*").eq("business_id", business.id).eq("is_active", true).order("name"),
    supabase.from("clients").select("id, full_name, phone").eq("business_id", business.id).order("full_name").limit(1000),
    supabase
      .from("time_off")
      .select("*")
      .eq("business_id", business.id)
      .lt("starts_at", istToDate(to, "00:00").toISOString())
      .gt("ends_at", istToDate(from, "00:00").toISOString()),
  ]);

  return (
    <CalendarView
      view={view}
      date={date}
      from={from}
      appointments={appointments}
      staff={(staff.data ?? []) as Staff[]}
      hours={(hours.data ?? []) as StaffHours[]}
      services={(services.data ?? []) as Service[]}
      clients={(clients.data ?? []) as Pick<Client, "id" | "full_name" | "phone">[]}
      timeOff={(timeOff.data ?? []) as TimeOff[]}
    />
  );
}
