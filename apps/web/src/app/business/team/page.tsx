import type { Service, Staff, StaffHours, TimeOff } from "@app/core";
import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { TeamManager } from "./team-manager";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const { business, supabase } = await requireBusiness();
  const [staff, hours, services, links, timeOff] = await Promise.all([
    supabase.from("staff").select("*").eq("business_id", business.id).order("is_active", { ascending: false }).order("sort_order"),
    supabase.from("staff_hours").select("*").eq("business_id", business.id),
    supabase.from("services").select("*").eq("business_id", business.id).eq("is_active", true).order("name"),
    supabase.from("staff_services").select("staff_id, service_id").eq("business_id", business.id),
    supabase.from("time_off").select("*").eq("business_id", business.id).gte("ends_at", new Date().toISOString()).order("starts_at"),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Team" description="Your staff, their working hours and the services they offer." />
      <TeamManager
        staff={(staff.data ?? []) as Staff[]}
        hours={(hours.data ?? []) as StaffHours[]}
        services={(services.data ?? []) as Service[]}
        links={links.data ?? []}
        timeOff={(timeOff.data ?? []) as TimeOff[]}
      />
    </div>
  );
}
