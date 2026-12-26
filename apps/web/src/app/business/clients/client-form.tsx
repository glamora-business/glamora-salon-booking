"use client";

import { CLIENT_TAGS, CLIENT_TAG_LABEL, type Client } from "@app/core";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import { Alert, Button, Field, Input, Textarea } from "@/components/ui";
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
      <Field label="Birthday" hint="Optional. Used only for the birthday email, if you turn it on in Settings.">
        <Input name="birthday" type="date" defaultValue={client?.birthday ?? ""} max={new Date().toISOString().slice(0, 10)} />
      </Field>
      {client?.birthday !== undefined && <input type="hidden" name="birthday_supported" value="1" />}
      {client?.tags !== undefined && (
        <fieldset>
          <legend className="text-sm font-medium text-neutral-700">Tags</legend>
          <input type="hidden" name="tags_supported" value="1" />
          <div className="mt-2 flex flex-wrap gap-2">
            {CLIENT_TAGS.map((t) => (
              <label key={t} className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                <input type="checkbox" name="tags" value={t} defaultChecked={client.tags?.includes(t)} className="h-4 w-4" />
                {CLIENT_TAG_LABEL[t]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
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
        <Sheet title="New client" onClose={() => setOpen(false)}>
          <ClientForm onDone={(id) => router.push(`/business/clients/${id}`)} />
        </Sheet>
      )}
    </>
  );
}
