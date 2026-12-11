"use client";

import { formatINR } from "@app/core";
import { useActionState, useRef, useTransition } from "react";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { createCoupon, deleteCoupon, setCouponActive } from "./actions";

export type Coupon = {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  min_spend: number;
  max_discount: number | null;
  expires_at: string | null;
  max_uses: number | null;
  first_booking_only: boolean;
  auto_apply: boolean;
  is_active: boolean;
  description: string | null;
  uses: number;
  given: number;
};

function describe(c: Coupon) {
  const off = c.type === "percent" ? `${Number(c.value)}% off${c.max_discount ? ` (up to ${formatINR(Number(c.max_discount))})` : ""}` : `${formatINR(Number(c.value))} off`;
  const rules = [
    Number(c.min_spend) > 0 && `min spend ${formatINR(Number(c.min_spend))}`,
    c.first_booking_only && "first booking only",
    c.max_uses && `${c.max_uses} uses max`,
    c.expires_at && `ends ${new Date(c.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`,
  ].filter(Boolean);
  return [off, ...rules].join(" · ");
}

export function OffersManager({ coupons }: { coupons: Coupon[] }) {
  const [state, action, pending] = useActionState(createCoupon, undefined);
  const [busy, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  if (state?.ok && form.current) form.current.reset();

  return (
    <div className="space-y-8">
      <Card className="p-4 sm:p-6">
        <h2 className="font-semibold">Create an offer</h2>
        <form ref={form} action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Code" hint="Customers type this at checkout, e.g. WELCOME10">
            <Input name="code" required maxLength={20} placeholder="WELCOME10" className="uppercase" autoComplete="off" />
          </Field>
          <Field label="Discount type">
            <Select name="type" defaultValue="percent">
              <option value="percent">Percentage off</option>
              <option value="flat">Flat ₹ off</option>
            </Select>
          </Field>
          <Field label="Discount value" hint="Percent (1-100) or rupees">
            <Input name="value" type="number" min="1" step="1" required />
          </Field>
          <Field label="Maximum discount (₹)" hint="Optional cap for percentage offers">
            <Input name="max_discount" type="number" min="1" step="1" />
          </Field>
          <Field label="Minimum spend (₹)">
            <Input name="min_spend" type="number" min="0" step="1" defaultValue={0} />
          </Field>
          <Field label="Total uses allowed" hint="Leave empty for unlimited">
            <Input name="max_uses" type="number" min="1" step="1" />
          </Field>
          <Field label="Last valid day" hint="Leave empty for no end date">
            <Input name="expires_at" type="date" />
          </Field>
          <Field label="Short description (optional)">
            <Input name="description" maxLength={120} placeholder="10% off for new clients" />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="first_booking_only" className="h-4 w-4" /> Only for a customer&apos;s first booking on Glamora
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="auto_apply" className="h-4 w-4" /> Apply automatically (no code needed)
          </label>
          <div className="space-y-3 sm:col-span-2">
            {state?.error && <Alert>{state.error}</Alert>}
            {state?.ok && <Alert tone="green">Offer created.</Alert>}
            <Button disabled={pending}>{pending ? "Saving…" : "Create offer"}</Button>
          </div>
        </form>
      </Card>

      <section>
        <h2 className="mb-3 font-semibold">Your offers</h2>
        {coupons.length === 0 ? (
          <EmptyState title="No offers yet" description="Create your first promo code to attract new clients." />
        ) : (
          <ul className="space-y-3">
            {coupons.map((c) => (
              <li key={c.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="font-mono">{c.code}</span>
                      <Badge tone={c.is_active ? "green" : "neutral"}>{c.is_active ? "Active" : "Paused"}</Badge>
                      {c.auto_apply && <Badge tone="brand">Automatic</Badge>}
                    </p>
                    <p className="mt-1 text-sm text-neutral-600">{describe(c)}</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Used {c.uses} {c.uses === 1 ? "time" : "times"} · {formatINR(c.given)} given as discounts
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={busy} onClick={() => startTransition(() => setCouponActive(c.id, !c.is_active))}>
                      {c.is_active ? "Pause" : "Resume"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => confirm(`Delete ${c.code}? Past bookings keep their discount.`) && startTransition(() => deleteCoupon(c.id))}
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
