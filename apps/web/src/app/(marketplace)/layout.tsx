import { PLANS } from "@app/core";
import { BeautyGuide } from "@/components/beauty-guide";
import { InstallPrompt } from "@/components/install-prompt";
import { AnnouncementMarquee } from "@/components/announcement-marquee";
import { SetupNotice } from "@/components/setup-notice";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { announcements } from "@/config/announcements";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";

export default async function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getT();
  const items = announcements.map((a) => ({
    text: t(`ann.${a.key}`),
    cta: t(`ann.${a.key}.cta`),
    href: a.href,
  }));
  return (
    <>
      <SetupNotice />
      <SiteHeader />
      <AnnouncementMarquee
        items={items}
        label={t("ann.label")}
        dismissLabel={t("ann.dismiss")}
      />
      <main id="main">{children}</main>
      <SiteFooter />
      <InstallPrompt />
      <BeautyGuide
        vars={{
          priceInr: PLANS.starter.monthly,
          trialDays: site.trialDays,
          supportEmail: site.supportEmail,
        }}
      />
    </>
  );
}
