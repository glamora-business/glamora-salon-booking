"use client";

import { useActionState } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { saveTaxSettings } from "./tax-actions";

export function TaxForm({ defaults }: { defaults: { legal_name: string | null; gstin: string | null; gst_rate: number } }) {
  const [state, action, pending] = useActionState(saveTaxSettings, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Legal / registered name" hint="Shown on invoices. Leave empty to use your business name.">
        <Input name="legal_name" defaultValue={defaults.legal_name ?? ""} maxLength={120} />
      </Field>
      <Field label="GSTIN" hint="Leave empty if you are not GST registered; customers then get a plain receipt.">
        <Input name="gstin" defaultValue={defaults.gstin ?? ""} maxLength={15} className="font-mono uppercase" placeholder="07ABCDE1234F1Z5" />
      </Field>
      <Field label="GST rate on your services" hint="Prices are treated as GST-inclusive.">
        <Select name="gst_rate" defaultValue={String(Number(defaults.gst_rate))}>
          {[0, 5, 12, 18, 28].map((r) => (
            <option key={r} value={r}>
              {r}%
            </option>
          ))}
        </Select>
      </Field>
      <div className="space-y-3 sm:col-span-2">
        {state?.error && <Alert>{state.error}</Alert>}
        {state?.ok && <Alert tone="green">Saved. New invoices will use these details.</Alert>}
        <Button disabled={pending}>{pending ? "Saving…" : "Save tax details"}</Button>
      </div>
    </form>
  );
}
