import type { SetupChecklist as Checklist } from "@app/core";
import { Check, Circle } from "lucide-react";
import Link from "next/link";

/** Getting-started card for salon owners. Hides itself once every step is done. */
export function SetupChecklist({ checklist }: { checklist: Checklist }) {
  if (checklist.complete) return null;
  const pct = Math.round((checklist.done / checklist.total) * 100);
  return (
    <section aria-labelledby="setup-title" className="mb-6 rounded-2xl border border-brand-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="setup-title" className="font-semibold">
          Finish setting up your salon
        </h2>
        <p className="text-sm text-neutral-500">
          {checklist.done} of {checklist.total} done
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-valuemin={0} aria-valuemax={checklist.total} aria-valuenow={checklist.done} aria-label="Setup progress">
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {checklist.items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className={`flex items-start gap-3 rounded-xl p-3 text-sm ring-1 transition-colors ${item.done ? "bg-neutral-50 text-neutral-500 ring-neutral-200" : "bg-white ring-neutral-200 hover:bg-brand-50 hover:ring-brand-200"}`}
            >
              {item.done ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" aria-hidden />}
              <span>
                <span className={`block font-medium ${item.done ? "line-through" : "text-neutral-900"}`}>{item.label}</span>
                {!item.done && <span className="block text-neutral-500">{item.hint}</span>}
                <span className="sr-only">{item.done ? "Done" : "Not done yet"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
