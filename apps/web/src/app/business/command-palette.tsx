"use client";

import { hasAccess, matchPaletteItems, type BusinessRole } from "@app/core";
import { Search, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/components/ui";
import { navItems, sectionAllowed } from "./nav";
import { searchClientsQuick, type QuickClient } from "./palette-actions";

export const OPEN_PALETTE_EVENT = "glamora:open-palette";

type Entry = { key: string; href: string; label: string; hint?: string; client?: boolean };

/** Quick jump to any section the role may open, or to a client. Opens with Ctrl+K or Cmd+K, or the Search button in the menu. */
export function CommandPalette({ role }: { role: BusinessRole }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [clients, setClients] = useState<QuickClient[]>([]);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const listId = useId();
  const canSearchClients = hasAccess(role, "operate");

  useEffect(() => {
    const show = () => {
      opener.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => {
          if (!o) opener.current = document.activeElement as HTMLElement | null;
          return !o;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_PALETTE_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_PALETTE_EVENT, show);
    };
  }, []);

  useEffect(() => {
    if (open) input.current?.focus();
    else {
      setQuery("");
      setClients([]);
      setActive(0);
      opener.current?.focus?.();
    }
  }, [open]);

  // Debounced client lookup; a newer keystroke cancels the older request's result.
  useEffect(() => {
    if (!open || !canSearchClients || query.trim().length < 2) {
      setClients([]);
      return;
    }
    let cancelled = false;
    const id = setTimeout(() => {
      searchClientsQuick(query)
        .then((r) => !cancelled && setClients(r))
        .catch(() => !cancelled && setClients([]));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [query, open, canSearchClients]);

  if (!open) return null;

  const sections = matchPaletteItems(
    navItems.filter((i) => sectionAllowed(role, i.href)).map((i) => ({ href: i.href, label: i.label })),
    query,
  );
  const entries: Entry[] = [
    ...sections.map((s) => ({ key: s.href, href: s.href, label: s.label })),
    ...clients.map((c) => ({ key: c.id, href: `/business/clients/${c.id}`, label: c.full_name, hint: c.phone ?? undefined, client: true })),
  ];
  const current = Math.min(active, Math.max(0, entries.length - 1));

  function go(e: Entry | undefined) {
    if (!e) return;
    setOpen(false);
    router.push(e.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((current + 1) % Math.max(1, entries.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((current - 1 + entries.length) % Math.max(1, entries.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(entries[current]);
    } else if (e.key === "Tab") {
      e.preventDefault(); // keep focus inside the palette
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Quick jump" onKeyDown={onKeyDown} className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10">
        <div className="flex items-center gap-2 border-b border-neutral-200 px-4">
          <Search className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={entries[current] ? `${listId}-${entries[current].key}` : undefined}
            placeholder={canSearchClients ? "Jump to a section or search clients" : "Jump to a section"}
            className="h-12 w-full bg-transparent text-base outline-none"
          />
          <kbd className="hidden rounded border border-neutral-200 px-1.5 py-0.5 text-[11px] text-neutral-400 sm:block">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" className="max-h-80 overflow-y-auto p-2">
          {entries.length === 0 && <li className="px-3 py-6 text-center text-sm text-neutral-500">Nothing found</li>}
          {entries.map((e, i) => (
            <li
              key={e.key}
              id={`${listId}-${e.key}`}
              role="option"
              aria-selected={i === current}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(e)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm", i === current ? "bg-brand-50 text-brand-800" : "text-neutral-700")}
            >
              {e.client && <UserRound className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />}
              <span className="min-w-0 flex-1 truncate font-medium">{e.label}</span>
              {e.hint && <span className="shrink-0 text-xs text-neutral-400">{e.hint}</span>}
              {!e.client && <span className="shrink-0 text-xs text-neutral-400">Go to</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
