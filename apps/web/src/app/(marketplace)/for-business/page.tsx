import { formatINR, PLANS } from "@app/core";
import { BarChart3, Bell, CalendarDays, Download, Globe, HandCoins, MessageCircle, ShieldCheck, Smartphone, Trash2, Users } from "lucide-react";
import { PlanCards } from "@/components/plan-cards";
import { Reveal } from "@/components/reveal";
import { ButtonLink, Card } from "@/components/ui";
import type { Metadata } from "next";
import { site, whatsappLink } from "@/config/site";
import { getLocale, getT } from "@/i18n/server";
import { CallbackForm } from "./callback-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("fb.metaTitle"), description: t("fb.metaText", { name: site.name }) };
}

const features = [
  { icon: CalendarDays, key: "f1" },
  { icon: Globe, key: "f2" },
  { icon: Users, key: "f3" },
  { icon: Bell, key: "f4" },
  { icon: BarChart3, key: "f5" },
  { icon: Smartphone, key: "f6" },
] as const;

const promises = [
  { icon: HandCoins, key: "d1" },
  { icon: Download, key: "d2" },
  { icon: ShieldCheck, key: "d3" },
  { icon: Trash2, key: "d4" },
] as const;

const faqKeys = ["trial", "commission", "payments", "cancel"] as const;
const STARTER = ["s1", "s2", "s3", "s4", "s5", "s6"] as const;
const PRO = ["p1", "p2", "p3", "p4", "p5", "p6"] as const;

export default async function ForBusinessPage() {
  const t = await getT();
  const locale = await getLocale();
  const vars = { name: site.name, number: site.whatsapp.display, email: site.supportEmail, price: formatINR(PLANS.starter.monthly), days: site.trialDays };
  const faqs = faqKeys.map((k) => ({ q: t(`pricing.faq.${k}.q`, vars), a: t(`pricing.faq.${k}.a`, vars) }));
  const wa = whatsappLink(t("fb.waMessage", vars));
  return (
    <>
      {/* Fresha: centred hero at every size, CTAs stacked on phones. */}
      <section className="bg-gradient-to-b from-white via-brand-50/60 to-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-14 pt-12 text-center sm:px-6 sm:pb-20 sm:pt-20 lg:px-8 lg:pb-24 lg:pt-24">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{t("fb.eyebrow", vars)}</p>
          <h1 className="mt-3 max-w-3xl text-[2.5rem] font-bold leading-[1.1] tracking-tight lg:text-[3.5rem]">
            {t("fb.title")}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-neutral-700">
            {t("fb.lead", vars)}
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <ButtonLink href="/signup?next=/business/onboarding" size="lg">
              {t("fb.start")}
            </ButtonLink>
            <ButtonLink href="#pricing" variant="outline" size="lg">
              {t("fb.seePricing")}
            </ButtonLink>
            <ButtonLink href="/demo" variant="ghost" size="lg">
              {t("fb.tryDemo")}
            </ButtonLink>
          </div>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"
          >
            <MessageCircle className="h-4 w-4" aria-hidden /> {t("fb.whatsapp", vars)}
          </a>
        </div>
      </section>

      <Reveal>
      <section id="demo" className="scroll-mt-20 mx-auto max-w-4xl px-4 pb-6 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{t("fb.demo.eyebrow")}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{t("fb.demo.title")}</h2>
          <p className="mx-auto mt-2 max-w-xl text-neutral-600">{t("fb.demo.text")}</p>
        </div>
        <div className="mt-6 overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 shadow-xl shadow-brand-900/10">
          <video
            key={locale}
            controls
            playsInline
            preload="none"
            poster={`/videos/glamora-demo-${locale}.jpg`}
            aria-label={t("fb.demo.title")}
            className="aspect-video w-full"
          >
            <source src={`/videos/glamora-demo-${locale}.mp4`} type="video/mp4" />
          </video>
        </div>
        <p className="mt-2 text-center text-xs text-neutral-500">{t("fb.demo.note")}</p>
      </section>
      </Reveal>

      <Reveal>
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <h2 className="max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">{t("fb.featuresTitle")}</h2>
        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, key }) => (
            <Card key={key} className="p-5 sm:p-6">
              <Icon className="h-6 w-6 text-brand-600" />
              <h3 className="mt-4 font-semibold">{t(`fb.${key}.title`)}</h3>
              <p className="mt-1 text-sm text-neutral-600">{t(`fb.${key}.text`)}</p>
            </Card>
          ))}
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{t("fb.dataEyebrow")}</p>
          <h2 className="mt-2 max-w-xl text-2xl font-bold tracking-tight sm:text-3xl">{t("fb.dataTitle")}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map(({ icon: Icon, key }) => (
              <Card key={key} className="p-5 sm:p-6">
                <Icon className="h-6 w-6 text-brand-600" aria-hidden />
                <h3 className="mt-4 font-semibold">{t(`fb.${key}.title`, vars)}</h3>
                <p className="mt-1 text-sm text-neutral-600">{t(`fb.${key}.text`, vars)}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section id="pricing" className="scroll-mt-16 bg-brand-50">
        <div className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("pricing.title")}</h2>
          <p className="mt-2 text-neutral-600">{t("pricing.subtitle")}</p>
          <PlanCards
            perMonth={t("pricing.perMonth")}
            note={t("pricing.gstTrial", vars)}
            cta={t("fb.start")}
            yearly={(p) => t("pricing.yearly", { price: p })}
            features={{ starter: STARTER.map((k) => t(`pricing.${k}`)), pro: PRO.map((k) => t(`pricing.${k}`)) }}
          />
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section id="callback" className="scroll-mt-16 bg-brand-50">
        <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("fb.callbackTitle")}</h2>
          <p className="mt-2 text-neutral-600">{t("fb.callbackText")}</p>
          <Card className="mt-8 p-5 sm:p-8">
            <CallbackForm cities={site.cities} />
          </Card>
          <p className="mt-4 text-center text-sm text-neutral-600">
            {t("fb.chat")}{" "}
            <a href={wa} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">
              {t("fb.whatsappShort", vars)}
            </a>
          </p>
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("fb.faqTitle")}</h2>
        <div className="mt-8 divide-y divide-neutral-200">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="cursor-pointer list-none py-4 font-semibold">{f.q}</summary>
              <p className="-mt-1 pb-4 text-neutral-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
      </Reveal>
    </>
  );
}
