"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  fillGuideText,
  findGuideTopics,
  GUIDE_TOPICS,
  type GuideGroup,
  type GuideTopic,
  type GuideVars,
} from "@app/core";
import { MessageCircleQuestion, X, ArrowLeft } from "lucide-react";
import { useI18n } from "@/i18n/provider";

const GROUPS: GuideGroup[] = ["care", "app", "business"];

/**
 * Beauty Guide: a small help widget with curated answers. No AI and nothing is
 * sent or stored; matching runs in the browser against reviewed content.
 */
const TEASER_KEY = "glamora-guide-teaser";

export function BeautyGuide({ vars }: { vars: GuideVars }) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<GuideTopic | null>(null);
  const [suggestions, setSuggestions] = useState<GuideTopic[] | null>(null);
  const [ai, setAi] = useState<{ question: string; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [teaser, setTeaser] = useState(false);

  // A friendly nudge a few seconds after the page opens: once per browser session, and never once the guide has been opened.
  useEffect(() => {
    if (open) {
      setTeaser(false);
      return;
    }
    try {
      if (sessionStorage.getItem(TEASER_KEY)) return;
    } catch {
      return;
    }
    const timer = setTimeout(() => setTeaser(true), 6000);
    return () => clearTimeout(timer);
  }, [open]);

  function dismissTeaser() {
    setTeaser(false);
    try {
      sessionStorage.setItem(TEASER_KEY, "1");
    } catch {
      /* private mode: the bubble may show again on the next page, which is fine */
    }
  }

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // The salon and booking pages have a fixed bottom action bar on mobile.
  if (pathname.startsWith("/s/")) return null;

  const fill = (s: string) => fillGuideText(s, vars);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    bodyRef.current?.scrollTo({ top: 0 });
    const question = query.trim();
    if (!question || loading) return;
    setAi(null);
    const { topics, confident } = findGuideTopics(question);
    // A clear match in the reviewed answers is instant and costs nothing.
    if (confident) {
      setTopic(topics[0]);
      setSuggestions(null);
      return;
    }
    setTopic(null);
    setSuggestions(null);
    setLoading(true);
    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question }),
      });
      const data = (await res.json()) as { reply?: string };
      if (res.ok && data.reply) {
        setAi({ question, text: data.reply });
        return;
      }
    } catch {
      // Network or server problem: fall through to the reviewed answers.
    } finally {
      setLoading(false);
    }
    setSuggestions(topics);
  }

  function reset() {
    setAi(null);
    setTopic(null);
    setSuggestions(null);
    setQuery("");
  }

  function pick(next: GuideTopic) {
    bodyRef.current?.scrollTo({ top: 0 });
    setTopic(next);
    setSuggestions(null);
  }

  const chip =
    "rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-left text-sm text-neutral-800 transition hover:border-brand-400 hover:bg-brand-50";

  return (
    <>
      {!open && teaser && (
        <div className="fixed bottom-20 right-4 z-40 max-w-[15rem] rounded-2xl rounded-br-sm bg-white p-3.5 pr-9 text-sm text-neutral-800 shadow-xl ring-1 ring-black/5 motion-safe:animate-[fade-in_0.35s_ease-out]">
          <button
            type="button"
            onClick={() => {
              dismissTeaser();
              setOpen(true);
            }}
            className="text-left font-medium hover:text-brand-700"
          >
            {t("guide.teaser")}
          </button>
          <button
            type="button"
            onClick={dismissTeaser}
            aria-label={t("guide.teaserClose")}
            className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            ×
          </button>
        </div>
      )}
      {!open && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => {
            dismissTeaser();
            setOpen(true);
          }}
          aria-haspopup="dialog"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <MessageCircleQuestion className="h-5 w-5" aria-hidden />
          {t("guide.open")}
        </button>
      )}

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={t("guide.title")}
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[380px]"
        >
          <div className="flex items-start justify-between gap-3 bg-brand-600 px-4 py-3 text-white">
            <div>
              <p className="font-semibold">{t("guide.title")}</p>
              <p className="text-xs text-white/85">{t("guide.subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                launcherRef.current?.focus();
              }}
              aria-label={t("guide.close")}
              className="rounded-full p-1 hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <div ref={bodyRef} className="flex-1 overflow-y-auto p-4" aria-live="polite">
            {loading ? (
              <p className="text-sm text-neutral-600" role="status">
                {t("guide.thinking")}
              </p>
            ) : ai ? (
              <div>
                <button
                  type="button"
                  onClick={reset}
                  className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden /> {t("guide.back")}
                </button>
                <p className="rounded-2xl rounded-br-sm bg-brand-50 px-3 py-2 text-sm text-neutral-800">{ai.question}</p>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-neutral-700">{ai.text}</p>
                <p className="mt-4 text-xs text-neutral-500">{t("guide.aiNote")}</p>
              </div>
            ) : topic ? (
              <div>
                <button
                  type="button"
                  onClick={reset}
                  className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden /> {t("guide.back")}
                </button>
                <h3 className="font-semibold text-neutral-900">{topic.q[locale]}</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-700">
                  {fill(topic.a[locale])}
                </p>
                {topic.cta && (
                  <Link
                    href={topic.cta.href}
                    onClick={() => setOpen(false)}
                    className="mt-4 inline-block rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    {topic.cta.label[locale]}
                  </Link>
                )}
                {topic.advice && (
                  <p className="mt-4 text-xs text-neutral-500">{t("guide.disclaimer")}</p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {suggestions && (
                  <div>
                    <p className="mb-2 text-sm text-neutral-700">
                      {suggestions.length === 0
                        ? t("guide.noMatch", { email: vars.supportEmail })
                        : t("guide.didYouMean")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map((s) => (
                        <button key={s.id} type="button" className={chip} onClick={() => pick(s)}>
                          {s.q[locale]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(suggestions === null || suggestions.length === 0) &&
                  GROUPS.map((g) => (
                    <div key={g}>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                        {t(`guide.group.${g}`)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {GUIDE_TOPICS.filter((x) => x.group === g).map((x) => (
                          <button key={x.id} type="button" className={chip} onClick={() => pick(x)}>
                            {x.q[locale]}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                {suggestions && suggestions.length > 0 && (
                  <button type="button" onClick={reset} className="text-sm font-medium text-brand-700 hover:underline">
                    {t("guide.more")}
                  </button>
                )}
              </div>
            )}
          </div>

          <form onSubmit={ask} className="flex gap-2 border-t border-neutral-200 p-3">
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={120}
              placeholder={t("guide.placeholder")}
              aria-label={t("guide.placeholder")}
              className="min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {t("guide.send")}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
