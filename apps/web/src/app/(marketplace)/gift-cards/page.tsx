import { Gift } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getUser } from "@/lib/auth";
import { giftCardSalesEnabled } from "@/lib/features";
import { GiftCardForm } from "./gift-card-form";

export const metadata = { title: "Gift cards" };

export default async function GiftCardsPage() {
  const t = await getT();
  if (!giftCardSalesEnabled()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <EmptyState
          icon={<Gift className="h-6 w-6" aria-hidden />}
          title={t("gift.soonTitle")}
          description={t("gift.soonText")}
          action={<ButtonLink href="/account/wallet">{t("wallet.title")}</ButtonLink>}
        />
      </div>
    );
  }
  const user = await getUser();
  return (
    <div className="mx-auto max-w-xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("gift.title")}</h1>
      <p className="mt-2 text-neutral-600">{t("gift.intro")}</p>
      {user ? (
        <GiftCardForm email={user.email ?? ""} />
      ) : (
        <ButtonLink href="/login?next=/gift-cards" className="mt-6">
          {t("gift.login")}
        </ButtonLink>
      )}
    </div>
  );
}
