"use client";

import { ArrowRight, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const DISMISS_KEY = "glamora-marquee-dismissed";

/**
 * Slim auto-scrolling strip of offers and trust messages.
 * - Pauses on hover and keyboard focus.
 * - With "reduce motion" enabled it becomes a static, wrapping list.
 * - Can be dismissed; stays hidden for the rest of the browser session.
 */
export type MarqueeItem = { text: string; cta: string; href: string };

export function AnnouncementMarquee({
  items: messages,
  label,
  dismissLabel,
}: {
  items: MarqueeItem[];
  label: string;
  dismissLabel: string;
}) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      setHidden(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // sessionStorage unavailable: keep the strip visible.
    }
  }, []);

  if (hidden || messages.length === 0) return null;

  const items = (suffix: string, interactive: boolean) =>
    messages.map((m, i) => (
      <li
        key={`${suffix}${i}`}
        className="flex shrink-0 items-center gap-2 px-6"
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-200" aria-hidden />
        <span>{m.text}</span>
        <Link
          href={m.href}
          tabIndex={interactive ? undefined : -1}
          className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 font-semibold underline-offset-2 transition-colors hover:bg-white hover:text-brand-800 focus-visible:bg-white focus-visible:text-brand-800"
        >
          {m.cta}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </li>
    ));

  return (
    <section
      aria-label={label}
      className="relative bg-brand-700 text-xs font-medium text-white sm:text-sm"
    >
      <div className="marquee group mx-auto flex min-h-9 items-center overflow-hidden pr-10">
        <ul className="marquee-track flex w-max shrink-0 items-center whitespace-nowrap py-2 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
          {items("a", true)}
        </ul>
        {/* Second copy makes the loop seamless; hidden from assistive tech and when motion is reduced. */}
        <ul
          aria-hidden
          className="marquee-track marquee-copy flex w-max shrink-0 items-center whitespace-nowrap py-2 group-hover:[animation-play-state:paused]"
        >
          {items("b", false)}
        </ul>
      </div>
      <button
        type="button"
        aria-label={dismissLabel}
        onClick={() => {
          setHidden(true);
          try {
            sessionStorage.setItem(DISMISS_KEY, "1");
          } catch {
            // Ignore: it will simply reappear on the next page load.
          }
        }}
        className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-brand-700 hover:bg-brand-600"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </section>
  );
}
