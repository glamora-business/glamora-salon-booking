// Single place to rebrand the product.
export const site = {
  name: "Glamora",
  tagline: "Book local beauty & wellness",
  description:
    "Discover and book top salons, barbers and spas near you. Free, easy salon software for businesses to manage bookings, clients and staff.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supportEmail: "myglamora.business@gmail.com",
  // Business WhatsApp number: digits with country code for links, and a readable form for display.
  whatsapp: { number: "919631223883", display: "+91 96312 23883" },
  // Add full profile URLs here to show social icons in the footer, e.g.
  // { label: "Instagram", href: "https://www.instagram.com/<handle>" }. Empty list hides the row.
  social: [] as { label: "Instagram" | "X" | "YouTube" | "LinkedIn" | "Facebook"; href: string }[],
  popularServices: ["Haircut", "Facial", "Bridal makeup", "Manicure", "Massage", "Beard trim"],
  cities: ["Delhi", "Mumbai", "Bengaluru", "Hyderabad", "Pune", "Chennai", "Kolkata", "Jaipur"],
  plan: {
    name: "Glamora Pro",
    priceInr: 999,
    trialDays: 14,
    features: [
      "Unlimited appointments & clients",
      "Online booking page + marketplace listing",
      "Team calendar, working hours & time off",
      "Email confirmations & reminders",
      "Sales and appointment reports",
      "No commission on your bookings",
    ],
  },
} as const;

/** wa.me link that opens a WhatsApp chat with an optional prefilled message. */
export function whatsappLink(text?: string) {
  return `https://wa.me/${site.whatsapp.number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
