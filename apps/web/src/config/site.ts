// Single place to rebrand the product.
export const site = {
  name: "Glamora",
  tagline: "Book local beauty & wellness",
  description:
    "Discover and book top salons, barbers and spas near you. Free, easy salon software for businesses to manage bookings, clients and staff.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supportEmail: "myglamora.business@gmail.com",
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
