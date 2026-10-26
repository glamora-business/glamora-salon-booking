"use client";

import { formatDuration, formatINR, type Service, type ServiceCategory, type Staff } from "@app/core";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Alert, Button, Card, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import { archiveService, deleteCategory, saveCategory, saveService } from "../actions";

type Link = { staff_id: string; service_id: string };

export function ServicesManager({ services, categories, staff, links }: { services: Service[]; categories: ServiceCategory[]; staff: Staff[]; links: Link[] }) {
  const [editing, setEditing] = useState<Service | "new" | null>(null);
  const [catState, catAction, catPending] = useActionState(saveCategory, undefined);
  const [, start] = useTransition();

  const groups = [
    ...categories.map((c) => ({ category: c as ServiceCategory | null, items: services.filter((s) => s.category_id === c.id) })),
    { category: null, items: services.filter((s) => !s.category_id) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> Add service
        </Button>
        <form action={catAction} className="flex gap-2">
          <Input name="name" placeholder="New category" className="w-44" />
          <Button variant="outline" disabled={catPending}>
            Add category
          </Button>
        </form>
      </div>
      {catState?.error && <Alert>{catState.error}</Alert>}

      {services.length === 0 && (
        <EmptyState
          title="No services yet"
          description="Add your first service, like “Haircut — 45 min — ₹500”."
          action={<Button onClick={() => setEditing("new")}>Add service</Button>}
        />
      )}

      {groups.map(({ category, items }) =>
        items.length === 0 && !category ? null : (
          <section key={category?.id ?? "none"}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{category?.name ?? "Uncategorised"}</h2>
              {category && items.length === 0 && (
                <button className="text-xs text-neutral-500 hover:text-red-600" onClick={() => start(() => deleteCategory(category.id))}>
                  Remove category
                </button>
              )}
            </div>
            <Card className="divide-y divide-neutral-200">
              {items.length === 0 && <p className="p-4 text-sm text-neutral-500">No services in this category.</p>}
              {items.map((s) => {
                const assigned = links.filter((l) => l.service_id === s.id).length;
                return (
                  <div key={s.id} className="flex items-center gap-4 p-4">
                    <div className="h-10 w-1 rounded-full bg-brand-500" />
                    <div className="flex-1">
                      <p className="font-medium">{s.name}</p>
                      <p className="text-sm text-neutral-500">
                        {formatDuration(s.duration_min)}
                        {s.buffer_min ? ` + ${s.buffer_min} min buffer` : ""} · {assigned} team member{assigned === 1 ? "" : "s"}
                        {!s.online_booking && " · not bookable online"}
                      </p>
                      {assigned === 0 && <p className="text-xs text-amber-700">Assign at least one team member so clients can book this.</p>}
                    </div>
                    <p className="font-semibold">{formatINR(s.price)}</p>
                    <button className="rounded-full p-2 hover:bg-neutral-100" onClick={() => setEditing(s)} aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100 hover:text-red-600"
                      onClick={() => confirm(`Remove ${s.name}?`) && start(() => archiveService(s.id))}
                      aria-label="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </Card>
          </section>
        ),
      )}

      {editing && (
        <ServiceDialog
          service={editing === "new" ? null : editing}
          categories={categories}
          staff={staff}
          assigned={editing === "new" ? staff.map((s) => s.id) : links.filter((l) => l.service_id === editing.id).map((l) => l.staff_id)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function ServiceDialog({
  service,
  categories,
  staff,
  assigned,
  onClose,
}: {
  service: Service | null;
  categories: ServiceCategory[];
  staff: Staff[];
  assigned: string[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState(saveService, undefined);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" onClick={onClose}>
      <Card className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-xl font-bold">{service ? "Edit service" : "New service"}</h2>
        <form action={action} className="space-y-4">
          {service && <input type="hidden" name="id" value={service.id} />}
          <Field label="Service name">
            <Input name="name" defaultValue={service?.name} required placeholder="e.g. Haircut & blow-dry" />
          </Field>
          <Field label="Category">
            <Select name="category_id" defaultValue={service?.category_id ?? categories[0]?.id ?? ""}>
              <option value="">Uncategorised</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Duration (min)">
              <Input name="duration_min" type="number" min={5} step={5} defaultValue={service?.duration_min ?? 30} required />
            </Field>
            <Field label="Price (₹)">
              <Input name="price" type="number" min={0} defaultValue={service?.price ?? ""} required />
            </Field>
            <Field label="Buffer (min)" hint="Cleanup after">
              <Input name="buffer_min" type="number" min={0} step={5} defaultValue={service?.buffer_min ?? 0} />
            </Field>
          </div>
          <Field label="Description">
            <Textarea name="description" defaultValue={service?.description ?? ""} />
          </Field>
          <div>
            <p className="mb-2 text-sm font-medium">Team members who do this service</p>
            <div className="flex flex-wrap gap-2">
              {staff.map((s) => (
                <label key={s.id} className="flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-1.5 text-sm">
                  <input type="checkbox" name="staff_ids" value={s.id} defaultChecked={assigned.includes(s.id)} className="accent-brand-600" />
                  {s.name}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="online_booking" defaultChecked={service?.online_booking ?? true} className="accent-brand-600" />
            Clients can book this online
          </label>
          {state?.error && <Alert>{state.error}</Alert>}
          <div className="flex gap-2">
            <Button disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
