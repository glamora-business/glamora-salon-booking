"use client";

import { Crosshair, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";

/** Asks the browser for the visitor's location only when tapped. The position lives in the URL, never in our database. */
export function NearMeButton({ active }: { active: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function go(near: string | null) {
    const next = new URLSearchParams(params.toString());
    if (near) {
      next.set("near", near);
      if (!next.get("sort")) next.set("sort", "nearest");
    } else {
      next.delete("near");
      if (next.get("sort") === "nearest") next.delete("sort");
    }
    router.push(`/search?${next.toString()}`);
  }

  function locate() {
    setError(null);
    if (!navigator.geolocation) return setError(t("near.unsupported"));
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        go(`${pos.coords.latitude.toFixed(3)},${pos.coords.longitude.toFixed(3)}`);
      },
      () => {
        setBusy(false);
        setError(t("near.denied"));
      },
      { timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }

  return (
    <div className="mt-4">
      {active ? (
        <button type="button" onClick={() => go(null)} className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          <Crosshair className="h-4 w-4" aria-hidden /> {t("near.active")} <X className="h-4 w-4" aria-hidden />
          <span className="sr-only">{t("near.clear")}</span>
        </button>
      ) : (
        <button type="button" onClick={locate} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold hover:border-brand-400 hover:text-brand-700 disabled:opacity-60">
          <Crosshair className="h-4 w-4" aria-hidden /> {busy ? t("near.locating") : t("near.button")}
        </button>
      )}
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
