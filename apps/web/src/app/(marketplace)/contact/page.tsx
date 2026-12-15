import { ArrowUpRight, Clock, Mail, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/landing-extras";
import { ButtonLink, Card } from "@/components/ui";
import { site, whatsappLink } from "@/config/site";
import { getT } from "@/i18n/server";
import { ContactForm } from "./contact-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("contact.metaTitle"), description: t("contact.metaText"), alternates: { canonical: "/contact" } };
}

const FAQS = ["cancel", "pay", "owner", "refund", "data"] as const;

export default async function ContactPage() {
  const t = await getT();
  const faqs = FAQS.map((k) => ({ q: t(`contact.faq.${k}.q`), a: t(`contact.faq.${k}.a`) }));
  const links = [
    { href: "/legal/refunds", label: t("contact.linkRefunds") },
    { href: "/pricing", label: t("contact.linkPricing") },
    { href: "/for-business", label: t("contact.linkBusiness") },
    { href: "/legal/privacy", label: t("contact.linkPrivacy") },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">{t("contact.eyebrow")}</p>
      <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">{t("contact.title")}</h1>
      <p className="mt-3 max-w-2xl text-neutral-600">{t("contact.subtitle")}</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Card className="p-5">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Mail className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0">
                <h2 className="font-semibold">{t("contact.emailTitle")}</h2>
                <a href={`mailto:${site.supportEmail}`} className="break-all text-sm font-medium text-brand-700 hover:underline">{site.supportEmail}</a>
                <p className="mt-1 text-sm text-neutral-600">{t("contact.emailText")}</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-green-50 text-green-700"><MessageCircle className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0">
                <h2 className="font-semibold">{t("contact.waTitle")}</h2>
                <p className="text-sm font-medium">{site.whatsapp.display}</p>
                <p className="mt-1 text-sm text-neutral-600">{t("contact.waText")}</p>
                <ButtonLink href={whatsappLink(t("contact.waMsg"))} target="_blank" rel="noopener noreferrer" variant="secondary" size="sm" className="mt-3">
                  {t("contact.waCta")} <ArrowUpRight className="h-4 w-4" aria-hidden />
                </ButtonLink>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock className="h-5 w-5" aria-hidden /></span>
              <div>
                <h2 className="font-semibold">{t("contact.hoursTitle")}</h2>
                <p className="mt-1 text-sm text-neutral-600">{t("contact.hoursText")}</p>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">{t("contact.linksTitle")}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex py-1 font-medium text-brand-700 hover:underline">{l.label}</Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="p-5 sm:p-7 lg:col-span-3">
          <h2 className="text-xl font-semibold">{t("contact.formTitle")}</h2>
          <div className="mt-5">
            <ContactForm />
          </div>
        </Card>
      </div>

      <FaqList title={t("contact.faqTitle")} items={faqs} />
    </div>
  );
}
