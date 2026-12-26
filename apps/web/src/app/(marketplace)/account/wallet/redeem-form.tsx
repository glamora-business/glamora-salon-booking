"use client";

import { formatINR } from "@app/core";
import { useActionState } from "react";
import { Alert, Button, Input } from "@/components/ui";
import { useI18n } from "@/i18n/provider";
import { redeemGiftCard } from "./actions";

export function RedeemForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(redeemGiftCard, undefined);
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm font-medium">{t("wallet.redeemTitle")}</p>
      <div className="flex gap-2">
        <Input name="code" placeholder={t("wallet.codePh")} maxLength={24} autoCapitalize="characters" autoComplete="off" aria-label={t("wallet.codePh")} required />
        <Button disabled={pending}>{t("wallet.redeem")}</Button>
      </div>
      {state?.error && <Alert>{t("wallet.redeemFailed")}</Alert>}
      {state?.amount !== undefined && <Alert tone="green">{t("wallet.redeemed", { amount: formatINR(state.amount) })}</Alert>}
    </form>
  );
}
