import { formatINR, PLAN_IDS, PLANS, type PlanId } from "@app/core";
import { Check } from "lucide-react";
import { ButtonLink, Card } from "@/components/ui";

/** The two plans side by side. Callers pass the text so each page can use its own language. */
export function PlanCards({ perMonth, note, cta, yearly, features }: {
  perMonth: string;
  note: string;
  cta: string;
  yearly: (price: string) => string;
  features: Record<PlanId, readonly string[]>;
}) {
  return (
    <div className="mx-auto mt-10 grid max-w-3xl gap-4 text-left sm:grid-cols-2 sm:gap-6">
      {PLAN_IDS.map((id) => (
        <Card key={id} className="flex flex-col p-6 shadow-xl shadow-brand-600/10 sm:p-8">
          <p className="font-semibold text-brand-700">{PLANS[id].name}</p>
          <p className="mt-2">
            <span className="text-4xl font-extrabold">{formatINR(PLANS[id].monthly)}</span>
            <span className="text-neutral-500"> {perMonth}</span>
          </p>
          <p className="mt-1 text-sm text-neutral-600">{yearly(formatINR(PLANS[id].yearly))}</p>
          <p className="mt-1 text-sm text-neutral-500">{note}</p>
          <ul className="mb-8 mt-6 space-y-3">
            {features[id].map((f) => (
              <li key={f} className="flex gap-2 text-sm">
                <Check className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> {f}
              </li>
            ))}
          </ul>
          <ButtonLink href="/signup?next=/business/onboarding" size="lg" variant={id === "pro" ? "primary" : "outline"} className="mt-auto w-full">
            {cta}
          </ButtonLink>
        </Card>
      ))}
    </div>
  );
}
