"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/**
 * Horizontal snap row (Fresha's venue lists). Swipe on touch; arrow buttons from `lg`.
 * Children should set their own width (e.g. `w-60 shrink-0`).
 */
export function Carousel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 16) * 2, behavior: "smooth" });
  };

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
        <h2 className="text-[1.375rem] font-bold tracking-tight xl:text-[1.75rem]">{title}</h2>
        <div className="flex items-center gap-2">
          {action}
          <div className="hidden gap-2 lg:flex">
            {([-1, 1] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => scroll(d)}
                className="grid h-10 w-10 place-items-center rounded-full border border-neutral-200 bg-white hover:bg-neutral-50"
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
