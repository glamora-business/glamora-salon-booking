"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";

/** Read-only text with a Copy button; falls back gracefully if the clipboard is blocked. */
export function CopyField({ label, value, multiline = false }: { label: string; value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text stays selectable above */
    }
  }
  return (
    <div>
      <p className="text-sm font-medium text-neutral-700">{label}</p>
      <div className="mt-1 flex items-start gap-2">
        <pre className={`min-w-0 flex-1 select-all whitespace-pre-wrap break-words rounded-xl bg-neutral-50 p-3 text-sm ring-1 ring-neutral-200 ${multiline ? "" : "truncate"}`}>{value}</pre>
        <Button type="button" variant="outline" size="sm" onClick={copy} aria-live="polite">
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}
