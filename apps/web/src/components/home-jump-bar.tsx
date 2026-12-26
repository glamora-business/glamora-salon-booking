"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/provider";
import { cn } from "./ui";

const SECTIONS = ["services", "how", "states", "recommended", "tour", "faq"] as const;

/** Sticky pill bar that links the home page sections together and highlights the one being read. */
export function HomeJumpBar() {
  const { t } = useI18n();
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const els = SECTIONS.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  return (
    <nav aria-label={t("home.jump.label")} className="sticky top-16 z-20 border-b border-neutral-200/70 bg-white/85 backdrop-blur-md lg:top-[4.5rem]">
      <ul className="no-scrollbar mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8 xl:max-w-7xl 3xl:max-w-[96rem]">
        {SECTIONS.map((id) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={active === id ? "true" : undefined}
              className={cn(
                "block rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                active === id ? "bg-brand-600 text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
              )}
            >
              {t(`home.jump.${id}`)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
