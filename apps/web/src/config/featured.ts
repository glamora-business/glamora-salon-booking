/** Sponsored placement plans. Prices live here (server side) and are never taken from the browser. */
export const featuredPlans = [
  { days: 7 as const, price: 499, label: "7 days", blurb: "Try it for a week" },
  { days: 30 as const, price: 1499, label: "30 days", blurb: "Best value, about ₹50 a day" },
];

export const MAX_SPONSORED_SLOTS = 3;
