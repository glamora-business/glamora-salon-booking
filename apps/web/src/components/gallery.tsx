"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/provider";

/** Photo grid for the salon page. Tapping a photo opens a full-screen viewer (arrows, Esc, swipe). */
export function Gallery({ photos, name, compact = false }: { photos: { id: string; url: string }[]; name: string; compact?: boolean }) {
  const { t } = useI18n();
  const [index, setIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const count = photos.length;

  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + count) % count)), [count]);
  const close = useCallback(() => {
    setIndex(null);
    opener.current?.focus();
  }, []);

  useEffect(() => {
    if (index === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [index, close, step]);

  const alt = (i: number) => t("gallery.alt", { name, n: i + 1 });
  const shown = photos.slice(0, 6);

  return (
    <>
      <div className={compact ? "mt-3 grid max-w-xs grid-cols-3 gap-1.5" : "grid grid-cols-2 gap-2 sm:grid-cols-3"}>
        {shown.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={(e) => {
              opener.current = e.currentTarget;
              setIndex(i);
            }}
            aria-label={t("gallery.open", { n: i + 1 })}
            className={`group relative overflow-hidden bg-neutral-100 ${compact ? "aspect-square rounded-lg" : "aspect-[4/3] rounded-xl"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={alt(i)} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
            {i === shown.length - 1 && count > shown.length && (
              <span className="absolute inset-0 grid place-items-center bg-black/55 text-lg font-semibold text-white">+{count - shown.length}</span>
            )}
          </button>
        ))}
      </div>

      {index !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("gallery.title", { name })}
          className="fixed inset-0 z-[60] flex flex-col bg-black/95"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-sm" aria-live="polite">
              {t("gallery.counter", { n: index + 1, total: count })}
            </span>
            <button ref={closeRef} type="button" onClick={close} aria-label={t("gallery.close")} className="rounded-full p-2 hover:bg-white/15">
              <X className="h-6 w-6" aria-hidden />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[index].url} alt={alt(index)} className="max-h-full max-w-full rounded-lg object-contain" />
            {count > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label={t("gallery.prev")} className="absolute left-2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70">
                  <ChevronLeft className="h-6 w-6" aria-hidden />
                </button>
                <button type="button" onClick={() => step(1)} aria-label={t("gallery.next")} className="absolute right-2 rounded-full bg-black/50 p-2 text-white hover:bg-black/70">
                  <ChevronRight className="h-6 w-6" aria-hidden />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
