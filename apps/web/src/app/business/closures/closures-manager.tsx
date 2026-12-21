"use client";

import { CalendarOff } from "lucide-react";
import { useActionState, useRef, useTransition } from "react";
import { Alert, Button, Card, EmptyState, Field, Input } from "@/components/ui";
import { useSuccessToast } from "@/components/toast";
import { addClosure, removeClosure } from "./actions";

export type Closure = { id: string; starts_on: string; ends_on: string; reason: string | null };

const fmt = (d: string) => new Date(`${d}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export function ClosuresManager({ closures, today }: { closures: Closure[]; today: string }) {
  const [state, action, pending] = useActionState(addClosure, undefined);
  const [busy, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  useSuccessToast(state, "Closed days saved.");
  if (state?.ok && form.current) form.current.reset();

  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-6">
        <h2 className="font-semibold">Close the salon</h2>
        <p className="mt-1 text-sm text-neutral-500">Nobody can book these days online, and customers see a notice on your salon page.</p>
        <form ref={form} action={action} className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="First day">
            <Input name="starts_on" type="date" min={today} required />
          </Field>
          <Field label="Last day" hint="Leave empty for one day">
            <Input name="ends_on" type="date" min={today} />
          </Field>
          <Field label="Reason (optional)">
            <Input name="reason" maxLength={80} placeholder="Diwali" />
          </Field>
          <div className="space-y-3 sm:col-span-3">
            {state?.error && <Alert>{state.error}</Alert>}
            {state?.ok && state.message && <Alert tone="green">{state.message}</Alert>}
            <Button disabled={pending}>{pending ? "Saving…" : "Close these days"}</Button>
          </div>
        </form>
      </Card>

      {closures.length === 0 ? (
        <EmptyState icon={<CalendarOff className="h-6 w-6" />} title="No closed days coming up" description="Add festival and holiday closures here so customers never book a day you are shut." />
      ) : (
        <Card className="divide-y divide-neutral-100">
          {closures.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{c.starts_on === c.ends_on ? fmt(c.starts_on) : `${fmt(c.starts_on)} to ${fmt(c.ends_on)}`}</p>
                {c.reason && <p className="text-sm text-neutral-500">{c.reason}</p>}
              </div>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => start(() => removeClosure(c.id))}>
                Reopen
              </Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
