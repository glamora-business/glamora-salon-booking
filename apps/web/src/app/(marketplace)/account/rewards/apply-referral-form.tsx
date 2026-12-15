"use client";

import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { applyReferralCode } from "./actions";

export function ApplyReferralForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(applyReferralCode, undefined);
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm font-medium">{t("rewards.haveCode")}</p>
      <div className="flex gap-2">
        <Input name="code" placeholder={t("rewards.codePh")} maxLength={20} autoCapitalize="characters" aria-label={t("rewards.haveCode")} required />
        <Button disabled={pending}>{t("rewards.apply")}</Button>
      </div>
      {state?.error && <Alert>{t("rewards.invalid")}</Alert>}
      {state?.ok && <Alert tone="green">{t("rewards.applied")}</Alert>}
    </form>
  );
}
