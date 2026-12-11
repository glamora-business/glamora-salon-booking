import { Mail, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./logo";

const link = "inline-block py-1.5 hover:text-neutral-950";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <nav aria-label={title}>
      <p className="mb-3 text-sm font-semibold">{title}</p>
      <ul className="space-y-0.5 text-sm text-neutral-600">{children}</ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:grid-cols-6 lg:px-8">
        <div className="col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-neutral-600">{site.description}</p>
          <a href={`mailto:${site.supportEmail}`} className="mt-4 inline-flex items-center gap-2 py-1.5 text-sm font-medium hover:text-brand-700">
            <Mail className="h-4 w-4" aria-hidden /> {site.supportEmail}
          </a>
          {site.social.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {site.social.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center rounded-full border border-neutral-200 px-3 text-xs font-semibold hover:bg-neutral-100"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Column title="For customers">
          <li><Link className={link} href="/search">Find a salon</Link></li>
          <li><Link className={link} href="/account">My bookings</Link></li>
          <li><Link className={link} href="/legal/refunds">Cancellations &amp; refunds</Link></li>
          <li><Link className={link} href="/legal/contact">Help and support</Link></li>
        </Column>

        <Column title="For business">
          <li><Link className={link} href="/for-business">Why {site.name}</Link></li>
          <li><Link className={link} href="/for-business#pricing">Pricing</Link></li>
          <li><Link className={link} href="/signup?next=/business/onboarding">List your salon</Link></li>
          <li><Link className={link} href="/login?next=/business/calendar">Business login</Link></li>
        </Column>

        <Column title="Popular cities">
          {site.cities.slice(0, 6).map((c) => (
            <li key={c}><Link className={link} href={`/search?city=${encodeURIComponent(c)}`}>Salons in {c}</Link></li>
          ))}
        </Column>

        <Column title="Popular services">
          {site.popularServices.map((q) => (
            <li key={q}><Link className={link} href={`/search?q=${encodeURIComponent(q)}`}>{q}</Link></li>
          ))}
        </Column>
      </div>

      <div className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-neutral-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© {new Date().getFullYear()} {site.name}. Made in India</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden /> Secure payments by Razorpay
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/terms">Terms</Link>
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/privacy">Privacy</Link>
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/refunds">Refunds</Link>
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/contact">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
