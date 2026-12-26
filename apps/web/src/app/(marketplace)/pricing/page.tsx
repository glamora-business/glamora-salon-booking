import { formatINR, FOUNDING_OFFER, PLAN_IDS, PLANS } from "@app/core";
import type { Metadata } from "next";
import { SavingsCalculator } from "@/components/savings-calculator";
import { FaqList } from "@/components/landing-extras";
import { JsonLd } from "@/components/json-ld";
import { PlanCards } from "@/components/plan-cards";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { isFoundingOfferOpen } from "@/lib/founding";
import { absoluteUrl } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("pricing.metaTitle"),
    description: t("pricing.metaText", { price: formatINR(PLANS.starter.monthly), days: site.trialDays }),
    alternates: { canonical: "/pricing" },
  };
}

const FEATURES = {
  starter: ["s1", "s2", "s3", "s4", "s5", "s6"],
  pro: ["p1", "p2", "p3", "p4", "p5", "p6"],
} as const;
const FAQS = ["trial", "cancel", "commission", "payments", "gst", "team", "data", "help"] as const;

export default async function PricingPage() {
  const t = await getT();
  const price = formatINR(PLANS.starter.monthly);
  const vars = { price, pro: formatINR(PLANS.pro.monthly), days: site.trialDays, email: site.supportEmail };
  const founding = await isFoundingOfferOpen();
  const faqs = FAQS.map((k) => ({ q: t(`pricing.faq.${k}.q`, vars), a: t(`pricing.faq.${k}.a`, vars) }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: site.name,
          description: t("pricing.metaText", { price, days: site.trialDays }),
          url: absoluteUrl("/pricing"),
          offers: PLAN_IDS.map((id) => ({ "@type": "Offer", name: PLANS[id].name, price: PLANS[id].monthly, priceCurrency: "INR", availability: "https://schema.org/InStock", url: absoluteUrl("/pricing") })),
        }}
      />
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("pricing.title")}</h1>
        <p className="mt-3 text-lg text-neutral-600">{t("pricing.subtitle")}</p>
      </header>

      <PlanCards
        perMonth={t("pricing.perMonth")}
        note={t("pricing.gstTrial", { days: site.trialDays })}
        cta={t("pricing.cta", { days: site.trialDays })}
        yearly={(p) => t("pricing.yearly", { price: p })}
        features={{ starter: FEATURES.starter.map((k) => t(`pricing.${k}`)), pro: FEATURES.pro.map((k) => t(`pricing.${k}`)) }}
      />
      {founding && (
        <p className="mx-auto mt-6 max-w-3xl rounded-2xl bg-brand-50 p-4 text-center text-sm font-medium">
          {t("pricing.founding", { salons: FOUNDING_OFFER.salons, price: formatINR(FOUNDING_OFFER.monthly), months: FOUNDING_OFFER.months })}
        </p>
      )}
      <p className="mt-4 text-center text-xs text-neutral-500">{t("pricing.noCard")}</p>

      <SavingsCalculator planPrice={PLANS.pro.monthly} />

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
