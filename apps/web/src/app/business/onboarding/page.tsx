import { redirect } from "next/navigation";
import { getCurrentBusiness, getProfile } from "@/lib/auth";
import { BusinessForm } from "../settings/business-form";

export const metadata = { title: "Set up your business" };

export default async function OnboardingPage() {
  if (await getCurrentBusiness()) redirect("/business/calendar");
  const profile = await getProfile();

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tell us about your business</h1>
      <p className="mt-2 text-neutral-500">
        This is what customers will see on your booking page{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}. You can change it later.
      </p>
      <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-4 sm:mt-8 sm:p-6">
        <BusinessForm mode="create" defaults={{ email: profile?.email ?? "", phone: profile?.phone ?? "" }} />
      </div>
    </div>
  );
}
