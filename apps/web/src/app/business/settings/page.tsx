import { Card, PageHeader } from "@/components/ui";
import { site } from "@/config/site";
import { requireBusiness } from "@/lib/auth";
import { BusinessForm } from "./business-form";
import { CoverUpload } from "./cover-upload";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { business } = await requireBusiness();
  const bookingUrl = `${site.url}/s/${business.slug}`;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Business settings" />
      <Card className="p-6">
        <h2 className="font-semibold">Your booking link</h2>
        <p className="mt-1 text-sm text-neutral-500">Share it on Instagram, WhatsApp and Google Business Profile.</p>
        <p className="mt-3 break-all rounded-lg bg-neutral-50 px-3 py-2 font-mono text-sm">{bookingUrl}</p>
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Cover photo</h2>
        <CoverUpload businessId={business.id} current={business.cover_url} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Details</h2>
        <BusinessForm mode="edit" defaults={business} />
      </Card>
    </div>
  );
}
