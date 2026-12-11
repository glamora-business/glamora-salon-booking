"use client";

// One overlay for every screen size: a bottom sheet on phones, then a centred
// dialog or a side drawer from `sm` up (the pattern Fresha uses).
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "./ui";

type Placement = "dialog" | "right" | "left" | "full";

const panel: Record<Placement, string> = {
  dialog:
    "mt-auto max-h-[92dvh] w-full rounded-t-3xl sm:m-auto sm:max-h-[90dvh] sm:rounded-2xl",
  right: "mt-auto max-h-[92dvh] w-full rounded-t-3xl sm:mt-0 sm:ml-auto sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none",
  left: "h-full w-[85vw] max-w-xs",
  full: "h-full w-full",
};

const widths = { md: "sm:max-w-lg", lg: "sm:max-w-xl" };

export function Sheet({
  title,
  onClose,
  children,
  placement = "dialog",
  size = "md",
  hideTitle = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  placement?: Placement;
  size?: keyof typeof widths;
  hideTitle?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Keep the latest onClose without re-running the focus effect when the parent re-renders.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    const opener = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";

    // Move focus into the dialog so keyboard and screen-reader users land inside it.
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab" || !panelRef.current) return;
      // Trap Tab / Shift+Tab inside the dialog.
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return e.preventDefault();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.(); // give focus back to the button that opened the dialog
    };
  }, []);

  // Portal to <body>: a parent with backdrop-filter (e.g. the sticky header) would
  // otherwise become the containing block and clip this fixed overlay.
  return createPortal(
    <div
      className={cn("fixed inset-0 z-50 flex bg-black/40", placement === "dialog" && "sm:p-4")}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "safe-bottom flex flex-col outline-none overflow-y-auto px-5 pt-5 shadow-xl sm:px-6 sm:pt-6",
          placement === "full" ? "bg-neutral-100" : "bg-white",
          panel[placement],
          placement === "dialog" && widths[size],
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {(placement === "dialog" || placement === "right") && <div className="mx-auto -mt-2 mb-3 h-1 w-10 shrink-0 rounded-full bg-neutral-200 sm:hidden" />}
        <div className={cn("mb-5 flex items-center justify-between gap-3", hideTitle && "mb-2")}>
          <h2 className={cn("text-xl font-bold", hideTitle && "sr-only")}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-neutral-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="pb-2">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
