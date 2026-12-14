import { ChevronDown } from "lucide-react";
import { JsonLd } from "./json-ld";

export type FaqItem = { q: string; a: string };

/** Accordion FAQ (native details, no JavaScript) with FAQPage structured data. */
export function FaqList({ title, items }: { title: string; items: FaqItem[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-12 max-w-3xl">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a.replace(/\n/g, " ") } })),
        }}
      />
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4 space-y-3">
        {items.map((f) => (
          <details key={f.q} className="group rounded-2xl bg-white ring-1 ring-neutral-200/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="h-5 w-5 shrink-0 text-neutral-500 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="whitespace-pre-line px-5 pb-5 text-sm leading-relaxed text-neutral-600">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/** ItemList structured data for the salons on a landing page (first 10). */
export function SalonItemList({ salons, urlFor }: { salons: { name: string; slug: string }[]; urlFor: (slug: string) => string }) {
  if (!salons.length) return null;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: salons.slice(0, 10).map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: urlFor(s.slug) })),
      }}
    />
  );
}
