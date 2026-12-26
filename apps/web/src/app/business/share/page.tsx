import Link from "next/link";
import { instagramBio, whatsappInvite } from "@app/core";
import QRCode from "qrcode";
import { Card, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { absoluteUrl } from "@/lib/seo";
import { CopyField } from "./copy-field";
import { PrintButton } from "./print-button";

export const metadata = { title: "Share your salon" };

export default async function SharePage() {
  const { business: b } = await requireBusiness("manage");
  const url = absoluteUrl(`/s/${b.slug}`);
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
  const embedUrl = absoluteUrl(`/embed/${b.slug}`);
  const iframeSnippet = `<iframe src="${embedUrl}" title="Book ${b.name}" width="100%" height="420" style="border:0;max-width:440px" loading="lazy"></iframe>`;
  const buttonSnippet = `<a href="${url}/book" target="_blank" rel="noopener" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#b04ab5;color:#fff;font:600 15px system-ui,sans-serif;text-decoration:none">Book now</a>`;
  const bio = instagramBio({ name: b.name, category: b.category, city: b.city });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Share your salon" description="Put your booking link where your customers already are: Instagram, WhatsApp and your shop door." />
      {!b.is_published && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Your salon is not published yet, so customers cannot book. Publish it in Settings before you share the link.</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-5 p-5">
          <h2 className="text-lg font-semibold">Links and text</h2>
          <CopyField label="Booking link" value={url} />
          <CopyField label="Instagram bio (paste it, then add the link above to the website field)" value={bio} multiline />
          <CopyField label="WhatsApp message" value={whatsappInvite({ name: b.name, url })} multiline />
        </Card>

        <div className="space-y-3">
          <div className="print-area rounded-2xl border border-neutral-200 bg-white p-8 text-center text-neutral-900">
            <p className="text-sm font-semibold uppercase tracking-widest text-neutral-500">Book online</p>
            <h2 className="mt-2 text-3xl font-extrabold leading-tight">{b.name}</h2>
            <div className="mx-auto mt-6 aspect-square w-full max-w-72" role="img" aria-label={`QR code for ${url}`} dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="mt-6 text-xl font-bold">Scan to book your appointment</p>
            <p className="mt-1 break-all text-sm text-neutral-600">{url}</p>
            <p className="mt-6 text-xs text-neutral-400">Powered by Glamora</p>
          </div>
          <PrintButton />
          <Link href="/business/share/menu" className="block rounded-xl border border-neutral-200 bg-white px-4 py-3 text-center text-sm font-semibold text-brand-700 hover:bg-brand-50">
            Printable service menu
          </Link>
        </div>
      </div>

      <Card className="space-y-5 p-5">
        <div>
          <h2 className="text-lg font-semibold">Add booking to your website</h2>
          <p className="mt-1 text-sm text-neutral-500">Paste one of these into your website, Wix, WordPress or Linktree page. Customers book without leaving your site.</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5">
            <CopyField label="Booking card (iframe)" value={iframeSnippet} multiline />
            <CopyField label="Book now button (link)" value={buttonSnippet} multiline />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-700">Preview</p>
            <iframe src={`/embed/${b.slug}`} title="Booking card preview" className="h-[420px] w-full max-w-[440px] rounded-xl border border-neutral-200" loading="lazy" />
          </div>
        </div>
      </Card>
    </div>
  );
}
