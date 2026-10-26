"use client";

import type { Client } from "@app/core";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Alert, Button, Card, Field, Input, Textarea } from "@/components/ui";
import { saveClient } from "../actions";

export function ClientForm({ client, onDone }: { client?: Client; onDone?: (id: string) => void }) {
  const [state, action, pending] = useActionState(saveClient, undefined);
  useEffect(() => {
    if (state?.ok && state.id) onDone?.(state.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form action={action} className="space-y-4">
      {client && <input type="hidden" name="id" value={client.id} />}
      <Field label="Full name">
        <Input name="full_name" defaultValue={client?.full_name} required />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Mobile">
          <Input name="phone" type="tel" defaultValue={client?.phone ?? ""} />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" defaultValue={client?.email ?? ""} />
        </Field>
      </div>
      <Field label="Notes" hint="Allergies, preferences, formulas — only your team sees this">
        <Textarea name="notes" defaultValue={client?.notes ?? ""} rows={4} />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && client && <Alert tone="green">Saved</Alert>}
      <Button disabled={pending}>{pending ? "Saving…" : "Save client"}</Button>
    </form>
  );
}

export function NewClientButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Add client
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onClick={() => setOpen(false)}>
          <Card className="w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-4 text-xl font-bold">New client</h2>
            <ClientForm onDone={(id) => router.push(`/business/clients/${id}`)} />
          </Card>
        </div>
      )}
    </>
  );
}
