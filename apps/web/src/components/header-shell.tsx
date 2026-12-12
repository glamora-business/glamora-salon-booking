"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "./ui";

/** Sticky header that gains a soft shadow once the page is scrolled, so it reads as floating above the content. */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b bg-white/90 backdrop-blur-md transition-shadow duration-200",
        scrolled ? "border-neutral-200 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.18)]" : "border-neutral-200/60",
      )}
    >
      {children}
    </header>
  );
}
