"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/**
 * Horizontal snap row (Fresha's venue lists). Swipe on touch; arrow buttons from `lg`.
 * Children should set their own width (e.g. `w-60 shrink-0`).
 */
export function Carousel({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 16) * 2, behavior: "smooth" });
  };

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">{title}</h2>
          {description && <p className="mt-2 max-w-2xl text-neutral-600">{description}</p>}
        </div>
        <div className="flex items-center gap-2">
          {action}
          <div className="hidden gap-2 lg:flex">
            {([-1, 1] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => scroll(d)}
                className="grid h-10 w-10 place-items-center rounded-full border border-neutral-200 bg-white transition-colors hover:border-brand-300 hover:text-brand-700"
                aria-label={d === 1 ? "Next" : "Previous"}
              >
                {d === 1 ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div
        ref={track}
        className="no-scrollbar scroll-snap-x -mx-4 flex scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
      >
        {children}
      </div>
    </section>
  );
}
