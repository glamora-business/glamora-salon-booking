"use client";

import { whatsappShareUrl } from "@app/core";
import { Check, Copy, MessageCircle, Printer } from "lucide-react";
import { useState } from "react";
import { Button, buttonClass, Card } from "@/components/ui";

/** The day's schedule as text, with Copy, WhatsApp and Print. Only the sheet itself is printed (see .print-area in globals.css). */
export function DaySheet({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the text stays selectable */
    }
  }
  return (
    <Card className="mt-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Day sheet</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copy} aria-live="polite">
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : "Copy"}
          </Button>
          <a href={whatsappShareUrl(text)} target="_blank" rel="noopener" className={buttonClass("outline", "sm")}>
            <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
          </a>
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden /> Print
          </Button>
        </div>
      </div>
      <div className="print-area mt-4 rounded-xl bg-neutral-50 p-4 ring-1 ring-neutral-200 print:bg-white print:ring-0">
        <pre className="select-all whitespace-pre-wrap break-words font-sans text-sm text-neutral-800 print:text-base print:text-black">{text}</pre>
      </div>
    </Card>
  );
}
