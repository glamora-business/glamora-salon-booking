"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "./error-boundary";
import { cn } from "./ui";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} d ago` : new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Header bell with unread count and a dropdown of the latest notifications.
 * Rows are created by database triggers; this component only reads them and marks them as read (RLS enforced).
 * Updates arrive through Supabase Realtime, and the list is refetched when the tab regains focus as a fallback.
 */
export function NotificationBell(props: { userId: string; className?: string }) {
  return (
    <ErrorBoundary>
      <NotificationBellInner {...props} />
    </ErrorBoundary>
  );
}

function NotificationBellInner({ userId, className }: { userId: string; className?: string }) {
  const supabase = useMemo(() => createClient(), []);
  // The bell can be mounted twice on one page (desktop and mobile nav). Supabase returns the same channel for the
  // same name, and adding callbacks to an already subscribed channel throws, so each instance needs its own name.
  const instanceId = useId();
  const [items, setItems] = useState<Notification[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // The panel is `fixed` so it is never clipped by scrollable parents such as the dashboard sidebar.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("notifications")
      .select("id,type,title,body,link,read_at,created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) {
      setStatus("error");
      return;
    }
    setItems((data ?? []) as Notification[]);
    setStatus("ready");
  }, [supabase]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`notifications:${userId}:${instanceId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => load())
      .subscribe();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      supabase.removeChannel(channel);
    };
  }, [supabase, userId, instanceId, load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = items.filter((n) => !n.read_at).length;

  async function markRead(id: string) {
    const now = new Date().toISOString();
    setItems((list) => list.map((n) => (n.id === id && !n.read_at ? { ...n, read_at: now } : n)));
    await supabase.from("notifications").update({ read_at: now }).eq("id", id);
  }

  async function markAllRead() {
    const now = new Date().toISOString();
    setItems((list) => list.map((n) => (n.read_at ? n : { ...n, read_at: now })));
    await supabase.from("notifications").update({ read_at: now }).is("read_at", null);
  }

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <button
        ref={button}
        type="button"
        onClick={() => {
          const rect = button.current?.getBoundingClientRect();
          if (rect) {
            const width = Math.min(384, window.innerWidth - 24);
            setPos({ top: rect.bottom + 8, left: Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12)) });
          }
          setOpen((o) => !o);
        }}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative inline-grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid min-w-[1.125rem] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-[1.125rem] text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && pos && (
        <div
          role="dialog"
          aria-label="Notifications"
          style={{ top: pos.top, left: pos.left, width: Math.min(384, typeof window === "undefined" ? 384 : window.innerWidth - 24) }}
          className="fixed z-50 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <p className="font-semibold">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unread === 0}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-neutral-100 disabled:pointer-events-none disabled:opacity-40"
            >
              <CheckCheck className="h-4 w-4" aria-hidden /> Mark all as read
            </button>
          </div>
          <div className="max-h-[min(24rem,70vh)] overflow-y-auto">
            {status === "loading" && <p className="px-4 py-8 text-center text-sm text-neutral-500">Loading…</p>}
            {status === "error" && (
              <p className="px-4 py-8 text-center text-sm text-neutral-500">
                Could not load notifications.{" "}
                <button type="button" onClick={load} className="cursor-pointer font-semibold text-brand-700">
                  Try again
                </button>
              </p>
            )}
            {status === "ready" && items.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-neutral-500">You are all caught up. New booking updates will show up here.</p>
            )}
            {status === "ready" && (
              <ul>
                {items.map((n) => {
                  const content = (
                    <>
                      <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-brand-600")} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn("truncate text-sm", n.read_at ? "font-medium" : "font-semibold")}>{n.title}</span>
                          <span className="shrink-0 text-xs text-neutral-500">{timeAgo(n.created_at)}</span>
                        </span>
                        {n.body && <span className="mt-0.5 line-clamp-2 block text-sm text-neutral-600">{n.body}</span>}
                      </span>
                    </>
                  );
                  const row = "flex w-full gap-3 border-b border-neutral-100 px-4 py-3 text-left last:border-0 hover:bg-neutral-50";
                  return (
                    <li key={n.id}>
                      {n.link ? (
                        <Link
                          href={n.link}
                          className={row}
                          onClick={() => {
                            markRead(n.id);
                            setOpen(false);
                          }}
                        >
                          {content}
                        </Link>
                      ) : (
                        <button type="button" className={cn(row, "cursor-pointer")} onClick={() => markRead(n.id)}>
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
