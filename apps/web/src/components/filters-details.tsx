"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Collapsible on phones, always expanded from the `md` breakpoint up. A closed <details> hides its content
 * whatever the CSS says, so on wide screens it has to be opened for real.
 */
export function FiltersDetails({ defaultOpen, children, className }: { defaultOpen: boolean; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      if (mql.matches && ref.current) ref.current.open = true;
    };
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);
  return (
    <details ref={ref} className={className} open={defaultOpen ? true : undefined}>
      {children}
    </details>
  );
}
