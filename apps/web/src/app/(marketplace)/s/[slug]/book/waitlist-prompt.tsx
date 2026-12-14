"use client";

import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { joinWaitlist, waitlistStatus } from "@/app/waitlist-actions";
import { Alert, Button } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

/** Shown when a day has no free time: lets the customer ask to be told if one opens up. */
export function WaitlistPrompt({ businessId, serviceId, date, isLoggedIn, loginNext }: { businessId: string; serviceId: string; date: string; isLoggedIn: boolean; loginNext: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    setJoined(false);
    setError(null);
    if (!isLoggedIn) return;
    let live = true;
    waitlistStatus(serviceId, date).then((v) => live && setJoined(v));
    return () => {
      live = false;
    };
  }, [serviceId, date, isLoggedIn]);

  function join() {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(loginNext)}`);
      return;
    }
    setError(null);
    start(async () => {
      const res = await joinWaitlist(businessId, serviceId, date);
      if (res.error) setError(res.error);
      else setJoined(true);
    });
  }

  return (
    <div className="mt-5 rounded-2xl bg-brand-50 p-4 text-left">
      <p className="flex items-center gap-2 font-semibold text-brand-800">
        <Bell className="h-4 w-4" aria-hidden /> {t("waitlist.cta")}
      </p>
      {joined ? (
        <p className="mt-1 text-sm text-neutral-700" role="status">
          {t("waitlist.joined")}
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-neutral-700">{t("waitlist.text")}</p>
          <Button size="sm" className="mt-3" disabled={pending} onClick={join}>
            {isLoggedIn ? (pending ? t("waitlist.joining") : t("waitlist.join")) : t("waitlist.login")}
          </Button>
        </>
      )}
      {error && <div className="mt-2"><Alert>{error}</Alert></div>}
    </div>
  );
}
