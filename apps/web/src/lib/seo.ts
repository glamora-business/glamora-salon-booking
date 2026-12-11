import { site } from "@/config/site";

/** City pages use lowercase slugs, e.g. "Bengaluru" <-> "bengaluru". */
export const citySlug = (city: string) => city.toLowerCase().replace(/\s+/g, "-");
export const cityFromSlug = (slug: string) => site.cities.find((c) => citySlug(c) === slug) ?? null;

/** Service landing pages: URL slug, display name and the search term sent to the database. */
export const serviceLandings = [
  { slug: "haircut", label: "Haircut", query: "Haircut", blurb: "cuts, styling and blow-dries" },
  { slug: "facial", label: "Facial", query: "Facial", blurb: "facials and skin treatments" },
  { slug: "bridal-makeup", label: "Bridal makeup", query: "Bridal", blurb: "bridal and party makeup" },
  { slug: "manicure", label: "Manicure", query: "Nail", blurb: "manicures, pedicures and nail art" },
  { slug: "massage", label: "Massage", query: "Massage", blurb: "massage and spa therapies" },
  { slug: "beard-trim", label: "Beard trim", query: "Beard", blurb: "beard trims and grooming" },
  { slug: "waxing", label: "Waxing", query: "Waxing", blurb: "waxing and hair removal" },
  { slug: "hair-colour", label: "Hair colour", query: "colour", blurb: "hair colour and highlights" },
] as const;

export const serviceFromSlug = (slug: string) => serviceLandings.find((s) => s.slug === slug) ?? null;

export const absoluteUrl = (path: string) => new URL(path, site.url).toString();
