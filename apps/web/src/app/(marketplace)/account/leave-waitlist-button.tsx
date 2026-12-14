"use client";

import { useTransition } from "react";
import { leaveWaitlist } from "@/app/waitlist-actions";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

export function LeaveWaitlistButton({ id }: { id: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <Button variant="outline" size="sm" disabled={pending} onClick={() => start(async () => void (await leaveWaitlist(id)))}>
      {t("waitlist.leave")}
    </Button>
  );
}
