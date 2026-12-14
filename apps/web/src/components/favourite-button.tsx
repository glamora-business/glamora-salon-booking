"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setFavourite } from "@/app/favourite-actions";
import { useI18n } from "@/i18n/provider";
import { cn } from "./ui";

/** Heart toggle. Signed-out visitors are sent to log in and brought back to the page they were on. */
export function FavouriteButton({
  businessId,
  saved: initial,
  signedIn,
  variant = "icon",
  className,
}: {
  businessId: string;
  saved: boolean;
  signedIn: boolean;
  variant?: "icon" | "pill";
  className?: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [saved, setSaved] = useState(initial);
  const [, start] = useTransition();
  const label = saved ? t("fav.remove") : t("fav.add");

  function toggle() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const next = !saved;
    setSaved(next); // optimistic
    start(async () => {
      const res = await setFavourite(businessId, next);
      if (res.error) setSaved(!next);
    });
  }

  const heart = <Heart className={cn("h-5 w-5", saved ? "fill-red-500 text-red-500" : "text-neutral-700")} aria-hidden />;
  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={saved}
        className={cn("inline-flex h-10 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-sm font-semibold hover:bg-neutral-50", className)}
      >
        {heart} {saved ? t("fav.saved") : t("fav.save")}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn("grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm backdrop-blur transition hover:scale-110", className)}
    >
      {heart}
    </button>
  );
}
