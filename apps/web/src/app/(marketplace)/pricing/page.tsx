import { formatINR } from "@app/core";
import { Check } from "lucide-react";
import type { Metadata } from "next";
import { SavingsCalculator } from "@/components/savings-calculator";
import { FaqList } from "@/components/landing-extras";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink, Card } from "@/components/ui";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { absoluteUrl } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("pricing.metaTitle"),
    description: t("pricing.metaText", { price: formatINR(site.plan.priceInr), days: site.plan.trialDays }),
    alternates: { canonical: "/pricing" },
  };
}

const FEATURES = ["f1", "f2", "f3", "f4", "f5", "f6"] as const;
const FAQS = ["trial", "cancel", "commission", "payments", "gst", "team", "data", "help"] as const;

export default async function PricingPage() {
  const t = await getT();
  const price = formatINR(site.plan.priceInr);
  const vars = { price, days: site.plan.trialDays, email: site.supportEmail };
  const faqs = FAQS.map((k) => ({ q: t(`pricing.faq.${k}.q`, vars), a: t(`pricing.faq.${k}.a`, vars) }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: site.plan.name,
          description: t("pricing.metaText", { price, days: site.plan.trialDays }),
          url: absoluteUrl("/pricing"),
          offers: { "@type": "Offer", price: site.plan.priceInr, priceCurrency: "INR", availability: "https://schema.org/InStock", url: absoluteUrl("/pricing") },
        }}
      />
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("pricing.title")}</h1>
        <p className="mt-3 text-lg text-neutral-600">{t("pricing.subtitle")}</p>
      </header>

      <Card className="mx-auto mt-10 max-w-md p-6 shadow-xl shadow-brand-600/10 sm:p-8">
        <p className="font-semibold text-brand-700">{site.plan.name}</p>
        <p className="mt-2">
          <span className="text-4xl font-extrabold sm:text-5xl">{price}</span>
          <span className="text-neutral-500"> {t("pricing.perMonth")}</span>
        </p>
        <p className="mt-1 text-sm text-neutral-500">{t("pricing.gstTrial", { days: site.plan.trialDays })}</p>
        <ul className="mt-6 space-y-3">
          {FEATURES.map((k) => (
            <li key={k} className="flex gap-2 text-sm">
              <Check className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> {t(`pricing.${k}`)}
            </li>
          ))}
        </ul>
        <ButtonLink href="/signup?next=/business/onboarding" size="lg" className="mt-8 w-full">
          {t("pricing.cta", { days: site.plan.trialDays })}
        </ButtonLink>
        <p className="mt-3 text-center text-xs text-neutral-500">{t("pricing.noCard")}</p>
      </Card>

      <SavingsCalculator planPrice={site.plan.priceInr} />

      <section className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-3">
        {(["nocommission", "nolock", "support"] as const).map((k) => (
          <div key={k} className="rounded-2xl bg-brand-50 p-5">
            <p className="font-semibold">{t(`pricing.${k}.title`)}</p>
            <p className="mt-1 text-sm text-neutral-600">{t(`pricing.${k}.text`)}</p>
          </div>
        ))}
      </section>

      <div className="mx-auto max-w-3xl">
        <FaqList title={t("pricing.faqTitle")} items={faqs} />
      </div>

      <p className="mt-10 text-center text-sm text-neutral-600">
        {t("pricing.talk")}{" "}
        <a href="/for-business#callback" className="font-semibold text-brand-700 hover:underline">
          {t("pricing.talkLink")}
        </a>
      </p>
    </div>
  );
}
