import { Mail, MessageCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { site, whatsappLink } from "@/config/site";
import { getT } from "@/i18n/server";
import { citySlug } from "@/lib/seo";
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

export async function SiteFooter() {
  const t = await getT();
  return (
    <footer className="mt-24 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:grid-cols-6 lg:px-8">
        <div className="col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-neutral-600">{t("footer.description")}</p>
          <a href={`mailto:${site.supportEmail}`} className="mt-4 inline-flex items-center gap-2 py-1.5 text-sm font-medium hover:text-brand-700">
            <Mail className="h-4 w-4" aria-hidden /> {site.supportEmail}
          </a>
          <a
            href={whatsappLink(`Hi ${site.name}, I need help.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-fit py-1.5 text-sm font-medium hover:text-emerald-700"
          >
            <span className="inline-flex items-center gap-2">
              <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp {site.whatsapp.display}
            </span>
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

        <Column title={t("footer.forCustomers")}>
          <li><Link className={link} href="/search">{t("nav.findSalon")}</Link></li>
          <li><Link className={link} href="/account">{t("nav.myBookings")}</Link></li>
          <li><Link className={link} href="/legal/refunds">{t("footer.cancellations")}</Link></li>
          <li><Link className={link} href="/legal/contact">{t("nav.help")}</Link></li>
        </Column>

        <Column title={t("footer.forBusiness")}>
          <li><Link className={link} href="/for-business">{t("footer.why", { name: site.name })}</Link></li>
          <li><Link className={link} href="/for-business#pricing">{t("nav.pricing")}</Link></li>
          <li><Link className={link} href="/signup?next=/business/onboarding">{t("footer.listSalon")}</Link></li>
          <li><Link className={link} href="/login?next=/business/calendar">{t("footer.businessLogin")}</Link></li>
        </Column>

        <Column title={t("footer.popularCities")}>
          {site.cities.slice(0, 6).map((c) => (
            <li key={c}><Link className={link} href={`/salons/${citySlug(c)}`}>{t("home.salonsIn", { city: c })}</Link></li>
          ))}
        </Column>

        <Column title={t("footer.popularServices")}>
          {site.popularServices.map((q) => (
            <li key={q}><Link className={link} href={`/search?q=${encodeURIComponent(q)}`}>{t(`service.${q}`)}</Link></li>
          ))}
        </Column>
      </div>

      <div className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-neutral-500 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© {new Date().getFullYear()} {site.name}. {t("footer.madeInIndia")}</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden /> {t("footer.securePayments")}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/terms">{t("footer.terms")}</Link>
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/privacy">{t("footer.privacy")}</Link>
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/refunds">{t("footer.refunds")}</Link>
            <Link className="py-1.5 hover:text-neutral-900" href="/legal/contact">{t("footer.contact")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
