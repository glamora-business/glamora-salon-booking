import { formatINR } from "@app/core";
import { PageHeader, Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { isPaymentsConfigured } from "@/lib/razorpay";
import { PaymentSettings } from "./payment-settings";

export const metadata = { title: "Online payments" };

export default async function PaymentsPage() {
  const { business, supabase } = await requireBusiness("owner", "payments");
  const { data } = await supabase
    .from("appointments")
    .select("amount_paid_online, payment_status")
    .eq("business_id", business.id)
    .in("payment_status", ["paid", "refund_pending", "refunded"]);
  const rows = data ?? [];
  const sum = (s: string) => rows.filter((r) => r.payment_status === s).reduce((t, r) => t + Number(r.amount_paid_online), 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Online payments" description="Take a deposit or the full amount when customers book online. Bookings are held for 15 minutes while they pay, and cancelled bookings are refunded automatically." />
      <PaymentSettings mode={business.payment_mode} depositPercent={business.deposit_percent} available={isPaymentsConfigured()} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Collected online" value={formatINR(sum("paid"))} />
        <Stat label="Refund in progress" value={formatINR(sum("refund_pending"))} />
        <Stat label="Refunded" value={formatINR(sum("refunded"))} />
      </div>
      <p className="text-sm text-neutral-500">
        Payments are received by Glamora and paid out to your bank account. Settlement of these payouts is handled outside the app for now.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </Card>
  );
}
