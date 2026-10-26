import { notFound } from "next/navigation";
import { site } from "@/config/site";

// Starter policy pages (Razorpay requires these before activating live payments).
// TEMPLATE TEXT — have a lawyer/CA review before launch and fill in your registered business details.
const LEGAL_ENTITY = "[Your registered business name]";
const ADDRESS = "[Registered address, City, State, PIN]";

const pages: Record<string, { title: string; body: string[] }> = {
  terms: {
    title: "Terms of Service",
    body: [
      `These terms govern your use of ${site.name}, operated by ${LEGAL_ENTITY}. By using the website you agree to them.`,
      `Customers: ${site.name} lets you discover and book appointments with independent salons and wellness businesses ("Venues"). The service itself is provided by the Venue, which is responsible for its quality, pricing and conduct. Payment for services is made directly to the Venue unless stated otherwise.`,
      `Businesses: subscriptions are billed monthly in advance through Razorpay. You are responsible for the accuracy of your listing, prices, staff schedules and for honouring bookings made through ${site.name}. You must not use client data for purposes other than serving those clients.`,
      "Bookings may be cancelled online up to 2 hours before the appointment. Venues may set their own policies for late cancellations and no-shows.",
      `We may suspend accounts that misuse the platform. ${site.name} is provided "as is" and our liability is limited to the subscription fees paid in the preceding 3 months, to the extent permitted by law.`,
      "These terms are governed by the laws of India. Courts at [City] have exclusive jurisdiction.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    body: [
      `${LEGAL_ENTITY} ("we") respects your privacy. This policy explains what we collect and why, in line with the Digital Personal Data Protection Act, 2023.`,
      "We collect: your name, email, mobile number and booking history when you create an account or book; business details, staff schedules and client records that Venues enter; and basic technical data (cookies needed to keep you signed in).",
      "We use it to: provide bookings and reminders, let Venues serve their clients, process subscription payments (via Razorpay — we never see full card details), prevent fraud and improve the service.",
      "When you book a Venue, your name, contact details and booking notes are shared with that Venue. We do not sell personal data.",
      "Data is stored with our infrastructure providers (Supabase, Vercel) and email provider (Resend). You can ask us to access, correct or delete your data by writing to us.",
      `Grievance officer: [Name], ${site.supportEmail}, ${ADDRESS}.`,
    ],
  },
  refunds: {
    title: "Cancellation & Refund Policy",
    body: [
      `Customers: ${site.name} does not charge customers for bookings. Services are paid at the Venue, so refunds for services are handled by the Venue directly.`,
      `Businesses: the ${site.plan.name} subscription can be cancelled at any time from Dashboard → Billing. Cancellation takes effect at the end of the current billing period; you keep access until then.`,
      "Subscription fees already charged are non-refundable, except where you were charged in error (e.g. duplicate charge), in which case we refund the amount to the original payment method within 7–10 working days.",
      `To request a refund, email ${site.supportEmail} with your registered email and the Razorpay payment ID.`,
    ],
  },
  contact: {
    title: "Contact Us",
    body: [
      `Email: ${site.supportEmail}`,
      "Phone: [+91 XXXXX XXXXX] (Mon–Sat, 10am–6pm IST)",
      `Address: ${LEGAL_ENTITY}, ${ADDRESS}`,
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(pages).map((page) => ({ page }));
}

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
  return { title: pages[(await params).page]?.title ?? "Not found" };
}

export default async function LegalPage({ params }: { params: Promise<{ page: string }> }) {
  const content = pages[(await params).page];
  if (!content) notFound();
  return (
    <article className="mx-auto max-w-3xl break-words px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{content.title}</h1>
      <p className="mt-2 text-sm text-neutral-500">Last updated: {new Date().getFullYear()}</p>
      <div className="mt-8 space-y-4 text-neutral-700">
        {content.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </article>
  );
}
