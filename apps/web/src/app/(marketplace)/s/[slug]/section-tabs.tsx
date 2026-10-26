"use client";

import { useEffect, useState } from "react";
import { cn } from "@/components/ui";

/** Sticky in-page tabs (Services · Team · Reviews · About) that follow the scroll position. */
export function SectionTabs({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      // A section counts as current once it reaches the band just below the sticky bars.
      { rootMargin: "-130px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  return (
    <nav className="sticky top-16 z-20 -mx-4 mt-6 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur sm:-mx-6 sm:px-6 lg:top-[4.5rem] lg:mx-0 lg:px-0">
      <div className="no-scrollbar flex gap-1 overflow-x-auto py-2">
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={() => setActive(s.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              active === s.id ? "bg-neutral-950 text-white" : "text-neutral-700 hover:bg-neutral-100",
            )}
          >
            {s.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
