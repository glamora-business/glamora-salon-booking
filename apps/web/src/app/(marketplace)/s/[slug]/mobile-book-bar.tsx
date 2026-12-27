"use client";

import { Check, MapPin, Share2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";

type Props = {
  name: string;
  bookHref: string | null;
  shareUrl: string;
  directionsUrl: string;
  summary: string;
  priceFrom: string | null;
};

/** Sticky bar on phones and tablets: Book now stays in reach, with Share and Directions beside it. */
export function MobileBookBar({ name, bookHref, shareUrl, directionsUrl, summary, priceFrom }: Props) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  async function share() {
    const text = t("salon.shareText", { name });
    try {
      if (navigator.share) await navigator.share({ title: name, text, url: shareUrl });
      else {
        await navigator.clipboard.writeText(`${text} ${shareUrl}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* the visitor closed the share sheet */
    }
  }

  const iconButton =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-brand-300 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

  return (
    <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 px-4 pt-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-semibold">{summary}</p>
          {priceFrom && <p className="truncate text-neutral-500">{priceFrom}</p>}
        </div>
        <button type="button" onClick={share} aria-label={copied ? t("confirm.copied") : t("salon.share")} className={iconButton}>
          {copied ? <Check className="h-5 w-5" aria-hidden /> : <Share2 className="h-5 w-5" aria-hidden />}
        </button>
        <a href={directionsUrl} target="_blank" rel="noreferrer" aria-label={t("salon.directionsShort")} className={iconButton}>
          <MapPin className="h-5 w-5" aria-hidden />
        </a>
        {bookHref ? (
          <Link href={bookHref} className="inline-flex h-11 shrink-0 items-center rounded-full bg-brand-600 px-5 text-base font-semibold text-white hover:bg-brand-700">
            {t("salon.bookNow")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
