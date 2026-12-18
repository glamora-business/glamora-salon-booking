"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useTransition } from "react";
import { Alert, Badge, Button, Card, Field, IconButton, Input, Select } from "@/components/ui";
import { inviteMember, removeMember } from "./access-actions";

export type MemberRow = { id: string; invited_email: string; role: string; staff_id: string | null; user_id: string | null };

const ROLES = [
  { value: "manager", label: "Manager", hint: "Calendar, clients, services, team and reports" },
  { value: "receptionist", label: "Receptionist", hint: "Calendar and clients" },
  { value: "stylist", label: "Stylist", hint: "Their own calendar only" },
];

export function AccessManager({ members, staff }: { members: MemberRow[]; staff: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(inviteMember, undefined);
  const [, start] = useTransition();
  const label = (r: string) => ROLES.find((x) => x.value === r)?.label ?? r;

  return (
    <Card className="p-4 sm:p-6">
      <h2 className="text-lg font-semibold">Dashboard access</h2>
      <p className="mt-1 text-sm text-neutral-600">Invite people to help run the salon. Only you see billing, payments, offers and settings.</p>

      {members.length > 0 && (
        <ul className="mt-4 divide-y divide-neutral-200 rounded-xl ring-1 ring-neutral-200">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.invited_email}</p>
                <p className="truncate text-xs text-neutral-500">
                  {label(m.role)}
                  {m.staff_id ? ` · ${staff.find((s) => s.id === m.staff_id)?.name ?? ""}` : ""}
                </p>
              </div>
              <Badge tone={m.user_id ? "green" : "amber"}>{m.user_id ? "Active" : "Invited"}</Badge>
              <IconButton label={`Remove ${m.invited_email}`} onClick={() => confirm("Remove this person's access?") && start(() => removeMember(m.id))}>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}

      <form action={action} className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field label="Email">
          <Input name="email" type="email" required maxLength={120} autoComplete="off" placeholder="name@example.com" />
        </Field>
        <Field label="Role">
          <Select name="role" defaultValue="receptionist">
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label} — {r.hint}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Team calendar (for stylists)">
          <Select name="staff_id" defaultValue="">
            <option value="">Not a stylist</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-end">
          <Button disabled={pending}>{pending ? "Inviting…" : "Send invitation"}</Button>
        </div>
        {state?.error && <div className="sm:col-span-2"><Alert>{state.error}</Alert></div>}
        {state?.ok && <div className="sm:col-span-2"><Alert tone="green">Invitation sent. They get access when they log in with that email.</Alert></div>}
      </form>
    </Card>
  );
}
