import { site } from "@/config/site";
import { OG_SIZE, renderCard } from "@/lib/og-card";

export const alt = `${site.name} — ${site.tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderCard({
    title: "Book salons, spas and barbers near you",
    subtitle: "Real reviews, live availability, instant confirmation",
    footer: "glamora · salon booking",
  });
}
