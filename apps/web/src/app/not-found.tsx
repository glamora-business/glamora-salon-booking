import { Search } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div className="max-w-md">
        <p className="font-heading text-6xl font-bold text-brand-600">404</p>
        <h1 className="mt-3 text-3xl font-bold text-neutral-950">
          {t("notFound.title")}
        </h1>
        <p className="mt-3 text-neutral-600">{t("notFound.text")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/search" size="lg">
            <Search className="h-4 w-4" aria-hidden /> {t("nav.searchSalons")}
          </ButtonLink>
          <ButtonLink href="/" variant="secondary" size="lg">
            {t("error.home")}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
