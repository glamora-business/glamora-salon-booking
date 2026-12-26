"use client";

import { formatINR } from "@app/core";
import { useActionState, useRef, useState, useTransition } from "react";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { createPackage, setPackageActive } from "./actions";

export type PackageRow = {
  id: string;
  kind: "sessions" | "membership";
  name: string;
  price: number;
  service_id: string | null;
  sessions: number | null;
  discount_percent: number | null;
  validity_days: number;
  is_active: boolean;
};
export type SoldRow = { id: string; name: string; buyer: string; detail: string; paid: string; until: string };

export function PackagesManager({ services, packages, sold }: { services: { id: string; name: string }[]; packages: PackageRow[]; sold: SoldRow[] }) {
  const [state, action, pending] = useActionState(createPackage, undefined);
  const [busy, startTransition] = useTransition();
  const [kind, setKind] = useState<"sessions" | "membership">("sessions");
  const form = useRef<HTMLFormElement>(null);
  if (state?.ok && form.current) form.current.reset();
  const serviceName = (id: string | null) => services.find((s) => s.id === id)?.name ?? "a service";

  return (
    <div className="space-y-8">
      <Card className="p-4 sm:p-6">
        <h2 className="font-semibold">Create a package</h2>
        <form ref={form} action={action} className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as "sessions" | "membership")}>
              <option value="sessions">Sessions of one service</option>
              <option value="membership">Membership (percent off)</option>
            </Select>
          </Field>
          <Field label="Name" hint="e.g. 5 facials or Gold membership">
            <Input name="name" required minLength={2} maxLength={80} />
          </Field>
          {kind === "sessions" ? (
            <>
              <Field label="Service">
                <Select name="service_id" required defaultValue="">
                  <option value="" disabled>
                    Choose a service
                  </option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Number of sessions" hint="2 to 50">
                <Input name="sessions" type="number" min="2" max="50" step="1" required />
              </Field>
            </>
          ) : (
            <Field label="Discount on every booking (%)" hint="5 to 50">
              <Input name="discount_percent" type="number" min="5" max="50" step="1" required />
            </Field>
          )}
          <Field label="Price (₹)">
            <Input name="price" type="number" min="1" step="1" required />
          </Field>
          <Field label="Valid for (days)" hint="30 to 730">
            <Input name="validity_days" type="number" min="30" max="730" step="1" defaultValue={180} required />
          </Field>
          <Field label="Short description (optional)">
            <Input name="description" maxLength={300} />
          </Field>
          <div className="space-y-3 sm:col-span-2">
            {state?.error && <Alert>{state.error}</Alert>}
            {state?.ok && <Alert tone="green">Package created. It is now on your salon page.</Alert>}
            <Button disabled={pending}>{pending ? "Saving…" : "Create package"}</Button>
          </div>
        </form>
      </Card>

      <section>
        <h2 className="mb-3 font-semibold">Your packages</h2>
        {packages.length === 0 ? (
          <EmptyState title="No packages yet" description="Create your first package to get customers to prepay and come back." />
        ) : (
          <ul className="space-y-3">
            {packages.map((p) => (
              <li key={p.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {p.name}
                      <Badge tone={p.is_active ? "green" : "neutral"}>{p.is_active ? "On sale" : "Paused"}</Badge>
                    </p>
                    <p className="mt-1 text-sm text-neutral-600">
                      {formatINR(Number(p.price))} ·{" "}
                      {p.kind === "sessions" ? `${p.sessions} sessions of ${serviceName(p.service_id)}` : `${p.discount_percent}% off every booking`} · valid {p.validity_days} days
                    </p>
                  </div>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => startTransition(() => setPackageActive(p.id, !p.is_active))}>
                    {p.is_active ? "Pause sales" : "Resume sales"}
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Sold</h2>
        {sold.length === 0 ? (
          <p className="text-sm text-neutral-500">Nothing sold yet.</p>
        ) : (
          <Card className="divide-y divide-neutral-100">
            {sold.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div>
                  <p className="font-medium">
                    {r.buyer} · {r.name}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {r.detail} · valid till {r.until}
                  </p>
                </div>
                <p className="font-semibold">{r.paid}</p>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
