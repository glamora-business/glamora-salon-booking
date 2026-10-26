import { formatINR } from "@app/core";
import { BarChart3, Bell, CalendarDays, Check, Globe, Smartphone, Users } from "lucide-react";
import { ButtonLink, Card } from "@/components/ui";
import { site } from "@/config/site";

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
      <section className="bg-neutral-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-200">{site.name} for business</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            The simplest way to run your salon
          </h1>
          <p className="mt-5 max-w-xl text-lg text-neutral-300">
            Bookings, calendar, clients and reminders in one place — and new customers from the {site.name} marketplace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/signup?next=/business/onboarding" variant="secondary" size="lg">
              Start free trial
            </ButtonLink>
            <ButtonLink href="#pricing" variant="outline" size="lg">
              See pricing
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="max-w-xl text-3xl font-bold tracking-tight">Everything you need to grow</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <Card key={title} className="p-6">
              <Icon className="h-6 w-6 text-brand-600" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-neutral-600">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-brand-50">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Simple, honest pricing</h2>
          <p className="mt-2 text-neutral-600">One plan. Every feature. No commission.</p>
          <Card className="mx-auto mt-10 max-w-md p-8 text-left shadow-xl shadow-brand-600/10">
            <p className="font-semibold text-brand-700">{site.plan.name}</p>
            <p className="mt-2">
              <span className="text-5xl font-extrabold">{formatINR(site.plan.priceInr)}</span>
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

      <section className="mx-auto max-w-3xl px-4 py-20">
        <h2 className="text-3xl font-bold tracking-tight">Questions</h2>
        <div className="mt-8 divide-y divide-neutral-200">
          {faqs.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none font-semibold">{f.q}</summary>
              <p className="mt-2 text-neutral-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
