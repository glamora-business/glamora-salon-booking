"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/i18n/provider";

/** Uses the phone's share sheet when available, otherwise copies the text to the clipboard. */
export function ShareButton({ text, url }: { text: string; url: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      type="button"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ text, url });
          else {
            await navigator.clipboard.writeText(`${text} ${url}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }
        } catch {
          /* user dismissed the share sheet */
        }
      }}
    >
      <Share2 className="h-4 w-4" aria-hidden /> {copied ? t("confirm.copied") : t("confirm.share")}
    </Button>
  );
}
