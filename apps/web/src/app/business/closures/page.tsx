import { istDateString } from "@app/core";
import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { ClosuresManager, type Closure } from "./closures-manager";

export const metadata = { title: "Closed days" };

export default async function ClosuresPage() {
  const { business, supabase } = await requireBusiness("manage");
  const today = istDateString();
  const { data } = await supabase.from("business_closures").select("id, starts_on, ends_on, reason").eq("business_id", business.id).gte("ends_on", today).order("starts_on");
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Closed days" description="Close the whole salon for a festival, a holiday or an event. Your team is blocked for those days in one step." />
      <ClosuresManager closures={(data ?? []) as Closure[]} today={today} />
    </div>
  );
}
