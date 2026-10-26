const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function formatINR(amount: number | string | null | undefined): string {
  return inr.format(Number(amount ?? 0));
}
