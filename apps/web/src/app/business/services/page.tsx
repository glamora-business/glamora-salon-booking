import type { Service, ServiceCategory, Staff } from "@app/core";
import { Alert, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { ServicesManager } from "./services-manager";

export const metadata = { title: "Services" };

export default async function ServicesPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const { business, supabase } = await requireBusiness("manage");
  const { welcome } = await searchParams;
  const [services, categories, staff, links] = await Promise.all([
    supabase.from("services").select("*").eq("business_id", business.id).eq("is_active", true).order("created_at"),
    supabase.from("service_categories").select("*").eq("business_id", business.id).order("sort_order"),
    supabase.from("staff").select("*").eq("business_id", business.id).eq("is_active", true).order("sort_order"),
    supabase.from("staff_services").select("staff_id, service_id").eq("business_id", business.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      {welcome && (
        <div className="mb-6">
          <Alert tone="green">
            🎉 Your business is set up and your free trial has started. Add your services below — then customers can book you online.
          </Alert>
        </div>
      )}
      <PageHeader title="Services" description="What you offer, how long it takes and what it costs." />
      <ServicesManager
        services={(services.data ?? []) as Service[]}
        categories={(categories.data ?? []) as ServiceCategory[]}
        staff={(staff.data ?? []) as Staff[]}
        links={links.data ?? []}
      />
    </div>
  );
}
