import { AnnouncementMarquee } from "@/components/announcement-marquee";
import { SetupNotice } from "@/components/setup-notice";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { announcements } from "@/config/announcements";

export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SetupNotice />
      <SiteHeader />
      <AnnouncementMarquee messages={announcements} />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
