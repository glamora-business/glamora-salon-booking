"use client";

import { useActionState, useState } from "react";
import { Alert, Button, Card, Field, Input, Select } from "@/components/ui";
import { savePaymentSettings } from "./actions";

export function PaymentSettings({ mode, depositPercent, available }: { mode: "none" | "deposit" | "full"; depositPercent: number; available: boolean }) {
  const [state, action, pending] = useActionState(savePaymentSettings, undefined);
  const [current, setCurrent] = useState(mode);
  return (
    <Card className="p-4 sm:p-6">
      <form action={action} className="space-y-4">
        <Field label="Collect payment when customers book online">
          <Select name="payment_mode" value={current} onChange={(e) => setCurrent(e.target.value as typeof mode)}>
            <option value="none">No, customers pay at the salon</option>
            <option value="deposit">A deposit to confirm the booking</option>
            <option value="full">The full amount upfront</option>
          </Select>
        </Field>
        {current === "deposit" && (
          <Field label="Deposit (% of the price)" hint="The rest is paid at the salon.">
            <Input name="deposit_percent" type="number" min="10" max="100" step="1" defaultValue={depositPercent} required />
          </Field>
        )}
        {current !== "none" && !available && (
          <Alert tone="amber">Online payments are not switched on for this deployment yet, so customers will still pay at the salon until they are.</Alert>
        )}
        {state?.error && <Alert>{state.error}</Alert>}
        {state?.ok && <Alert tone="green">Saved.</Alert>}
        <Button disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </form>
    </Card>
  );
}
