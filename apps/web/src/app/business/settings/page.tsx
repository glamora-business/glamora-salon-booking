import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { site } from "@/config/site";
import { requireBusiness } from "@/lib/auth";
import { hasFeature } from "@app/core";
import { BusinessForm } from "./business-form";
import { CoverUpload } from "./cover-upload";
import { GalleryManager } from "./gallery-manager";
import { LocationForm } from "./location-form";
import { AudienceForm, ClientMessagesForm, ReviewRequestsForm, SummaryForm, GoogleReviewForm } from "./summary-form";
import { TaxForm } from "./tax-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { business, supabase } = await requireBusiness();
  const { data: photos } = await supabase.from("business_photos").select("id, url").eq("business_id", business.id).order("sort_order");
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
        <h2 className="mb-1 font-semibold">Photo gallery</h2>
        <p className="mb-4 text-sm text-neutral-500">Show your work. Customers see these photos on your salon page. Up to 12 photos.</p>
        <GalleryManager businessId={business.id} photos={photos ?? []} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Map location</h2>
        <LocationForm
          current={business.latitude != null && business.longitude != null ? `${business.latitude}, ${business.longitude}` : ""}
          mapsQuery={[business.name, business.address, business.area, business.city].filter(Boolean).join(", ")}
        />
      </Card>
      <Card className="p-6">
        <h2 className="mb-1 font-semibold">Tax and invoices</h2>
        <p className="mb-4 text-sm text-neutral-500">Used for the receipts and GST invoices your clients can download.</p>
        <TaxForm defaults={{ legal_name: business.legal_name, gstin: business.gstin, gst_rate: business.gst_rate }} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Who you serve</h2>
        <AudienceForm audience={business.audience ?? "everyone"} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Google reviews</h2>
        <GoogleReviewForm url={business.google_review_url ?? ""} />
      </Card>
      {hasFeature(business, "weekly-summary") && (
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Weekly summary email</h2>
          <SummaryForm enabled={business.weekly_summary !== false} />
        </Card>
      )}
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Review requests</h2>
        <ReviewRequestsForm enabled={business.review_requests !== false} />
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Win-back and birthday messages</h2>
        <ClientMessagesForm
          winBack={business.win_back_enabled === true}
          days={business.win_back_days ?? 60}
          winBackOffer={business.win_back_offer ?? ""}
          birthday={business.birthday_enabled === true}
          birthdayOffer={business.birthday_offer ?? ""}
        />
      </Card>
      <Card className="p-6">
        <h2 className="mb-1 font-semibold">Export your data</h2>
        <p className="mb-4 text-sm text-neutral-500">Your data is yours. Download it as a spreadsheet (CSV) any time. To delete your account and data, email {site.supportEmail}.</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/business/export?type=clients" prefetch={false} variant="outline" size="sm">
            Download clients
          </ButtonLink>
          <ButtonLink href="/business/export?type=appointments" prefetch={false} variant="outline" size="sm">
            Download appointments
          </ButtonLink>
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Details</h2>
        <BusinessForm mode="edit" defaults={business} />
      </Card>
    </div>
  );
}
