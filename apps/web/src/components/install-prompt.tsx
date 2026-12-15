"use client";

import { installPromptDue, isIosSafari } from "@app/core";
import { Download, Share, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

const KEY = "glamora-install-dismissed";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * Small, dismissible "install the app" card. Chromium browsers get a real install button;
 * iPhone Safari gets the manual steps. Hidden when already installed, for 30 days after dismissal,
 * and on salon and booking pages where the bottom of the screen belongs to the Book now bar.
 */
export function InstallPrompt() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const stored = Number(localStorage.getItem(KEY));
    if (standalone || !installPromptDue(stored || null, Date.now())) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const reveal = () => {
      timer = setTimeout(() => setVisible(true), 8000);
    };
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
      reveal();
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => setVisible(false);
    window.addEventListener("appinstalled", onInstalled);
    if (isIosSafari(navigator.userAgent, navigator.maxTouchPoints)) {
      setIos(true);
      reveal();
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!visible || (!deferred && !ios) || pathname.startsWith("/s/")) return null;

  const dismiss = () => {
    localStorage.setItem(KEY, String(Date.now()));
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label={t("pwa.title")}
      className="safe-bottom fixed bottom-3 left-3 right-20 z-40 rounded-2xl border border-neutral-200 bg-white p-4 shadow-lg sm:right-auto sm:max-w-sm"
    >
      <button type="button" onClick={dismiss} aria-label={t("pwa.dismiss")} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100">
        <X className="h-4 w-4" aria-hidden />
      </button>
      <p className="pr-8 font-semibold">{t("pwa.title")}</p>
      {deferred ? (
        <>
          <p className="mt-1 text-sm text-neutral-600">{t("pwa.text")}</p>
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              type="button"
              onClick={async () => {
                await deferred.prompt();
                const choice = await deferred.userChoice;
                if (choice.outcome === "dismissed") localStorage.setItem(KEY, String(Date.now()));
                setDeferred(null);
                setVisible(false);
              }}
            >
              <Download className="h-4 w-4" aria-hidden /> {t("pwa.install")}
            </Button>
            <Button size="sm" variant="ghost" type="button" onClick={dismiss}>
              {t("pwa.later")}
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-neutral-600">
          {t("pwa.iosBefore")} <Share className="inline h-4 w-4" aria-label="Share" /> {t("pwa.iosAfter")}
        </p>
      )}
    </div>
  );
}
