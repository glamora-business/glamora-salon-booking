"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { buttonClass } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

/** Shown when a page throws while rendering. The rest of the site keeps working and the visitor can retry. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div className="max-w-md">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">
          {t("error.eyebrow")}
        </p>
        <h1 className="mt-3 text-3xl font-bold text-neutral-950">
          {t("error.title")}
        </h1>
        <p className="mt-3 text-neutral-600">{t("error.text")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className={buttonClass("primary", "lg")}
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> {t("error.retry")}
          </button>
          <Link href="/" className={buttonClass("secondary", "lg")}>
            {t("error.home")}
          </Link>
        </div>
        {error.digest && (
          <p className="mt-6 text-xs text-neutral-500">
            {t("error.reference", { id: error.digest })}
          </p>
        )}
      </div>
    </div>
  );
}
