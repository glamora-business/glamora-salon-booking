import { formatINR } from "@app/core";
import { BarChart3, Bell, CalendarDays, Check, Download, Globe, HandCoins, MessageCircle, ShieldCheck, Smartphone, Trash2, Users } from "lucide-react";
import { ButtonLink, Card } from "@/components/ui";
import { site, whatsappLink } from "@/config/site";
import { CallbackForm } from "./callback-form";

export const metadata = { title: "Salon software for business", description: `Online booking, calendar and client management for salons, spas and barbershops. Try ${site.name} free.` };

const features = [
  { icon: CalendarDays, title: "Smart calendar", text: "See every staff member’s day at a glance. Add walk-ins and phone bookings in seconds." },
  { icon: Globe, title: "Online booking 24/7", text: "Your own booking page plus a listing on the marketplace to win new clients." },
  { icon: Users, title: "Client records", text: "Visit history, notes, allergies and spend — all in one place." },
  { icon: Bell, title: "Automatic reminders", text: "Confirmations and reminders cut no-shows without a single phone call." },
  { icon: BarChart3, title: "Reports", text: "Track revenue, bookings and your best-selling services." },
  { icon: Smartphone, title: "Works on any device", text: "Run your salon from a phone, tablet or the front desk PC." },
];

const faqs = [
  { q: "Is there a free trial?", a: `Yes — ${site.plan.trialDays} days, with every feature. No card needed to start.` },
  { q: "Do you take commission on bookings?", a: "No. You pay one flat monthly price and keep 100% of your revenue." },
  { q: "Can my clients pay online?", a: "Clients pay at your venue today. Online deposits and prepayment are coming soon." },
  { q: "Can I cancel any time?", a: "Yes. Cancel from the Billing page whenever you want — no lock-in." },
];

export default function ForBusinessPage() {
  return (
    <>
      {/* Fresha: centred hero at every size, CTAs stacked on phones. */}
      <section className="bg-gradient-to-b from-white via-brand-50/60 to-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-14 pt-12 text-center sm:px-6 sm:pb-20 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{site.name} for business</p>
          <h1 className="mt-3 max-w-3xl text-[2.5rem] font-bold leading-[1.1] tracking-tight lg:text-[3.5rem]">
            The simplest way to run your salon
          </h1>
          <p className="mt-5 max-w-xl text-lg text-neutral-700">
            Bookings, calendar, clients and reminders in one place — and new customers from the {site.name} marketplace.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <ButtonLink href="/signup?next=/business/onboarding" size="lg">
              Start free trial
            </ButtonLink>
            <ButtonLink href="#pricing" variant="outline" size="lg">
              See pricing
            </ButtonLink>
          </div>
          <a
            href={whatsappLink(`Hi, I own a salon and want to know more about ${site.name}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"
          >
            <MessageCircle className="h-4 w-4" aria-hidden /> Questions? WhatsApp us on {site.whatsapp.display}
          </a>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <h2 className="max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">Everything you need to grow</h2>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <Card key={title} className="p-5 sm:p-6">
              <Icon className="h-6 w-6 text-brand-600" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-neutral-600">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">Your data, your business</p>
          <h2 className="mt-2 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">Records you can stand behind.</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: HandCoins, title: "No commission", text: "One flat monthly price. You keep 100% of what your clients pay." },
              { icon: Download, title: "Take your data with you", text: "Download your clients and appointments as a spreadsheet any time from Settings." },
              { icon: ShieldCheck, title: "We do not sell your data", text: "Your client list is yours. We never sell personal data, and we show no ads." },
              { icon: Trash2, title: "Delete on request", text: `Want out? Email ${site.supportEmail} and we will delete your account and data.` },
            ].map(({ icon: Icon, title, text }) => (
              <Card key={title} className="p-5 sm:p-6">
                <Icon className="h-6 w-6 text-brand-600" aria-hidden />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-neutral-600">{text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-16 bg-brand-50">
        <div className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Simple, honest pricing</h2>
          <p className="mt-2 text-neutral-600">One plan. Every feature. No commission.</p>
          <Card className="mx-auto mt-10 max-w-md p-6 text-left shadow-xl sm:p-8 shadow-brand-600/10">
            <p className="font-semibold text-brand-700">{site.plan.name}</p>
            <p className="mt-2">
              <span className="text-4xl font-extrabold sm:text-5xl">{formatINR(site.plan.priceInr)}</span>
              <span className="text-neutral-500"> / month per salon</span>
            </p>
            <p className="mt-1 text-sm text-neutral-500">+ GST · {site.plan.trialDays}-day free trial</p>
            <ul className="mt-6 space-y-3">
              {site.plan.features.map((f) => (
                <li key={f} className="flex gap-2 text-sm">
                  <Check className="h-5 w-5 shrink-0 text-emerald-600" /> {f}
                </li>
              ))}
            </ul>
            <ButtonLink href="/signup?next=/business/onboarding" size="lg" className="mt-8 w-full">
              Start free trial
            </ButtonLink>
          </Card>
        </div>
      </section>

      <section id="callback" className="scroll-mt-16 bg-brand-50">
        <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Want us to set it up with you?</h2>
          <p className="mt-2 text-neutral-600">Leave your details and we will call or WhatsApp you, and help you add your services and team.</p>
          <Card className="mt-8 p-5 sm:p-8">
            <CallbackForm cities={site.cities} />
          </Card>
          <p className="mt-4 text-center text-sm text-neutral-600">
            Prefer to chat?{" "}
            <a href={whatsappLink(`Hi, I own a salon and want to know more about ${site.name}.`)} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">
              WhatsApp {site.whatsapp.display}
            </a>
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Questions</h2>
        <div className="mt-8 divide-y divide-neutral-200">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="cursor-pointer list-none py-4 font-semibold">{f.q}</summary>
              <p className="-mt-1 pb-4 text-neutral-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
