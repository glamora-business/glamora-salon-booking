import "server-only";
import { buildGuidePrompt, cleanGuideReply, PLANS } from "@app/core";
import { site } from "@/config/site";

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const PER_IP_LIMIT = 12; // questions per IP...
const WINDOW_MS = 10 * 60 * 1000; // ...per 10 minutes
const DAILY_LIMIT = Number(process.env.GUIDE_DAILY_LIMIT) || 500;

export const isGuideAiConfigured = () => !!process.env.GEMINI_API_KEY;

// Best-effort limits kept in memory. On serverless each instance counts on its own, so these
// are a safety net against abuse, not an exact quota; Google's own free-tier cap is the hard stop.
const hits = new Map<string, number[]>();
let day = { key: "", count: 0 };

export function allowRequest(ip: string): boolean {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  if (day.key !== today) day = { key: today, count: 0 };
  if (day.count >= DAILY_LIMIT) return false;
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_IP_LIMIT) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  day.count++;
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return true;
}

/** Returns the reply text, or null when the AI is unavailable (caller falls back to the curated guide). */
export async function askGemini(question: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: buildGuidePrompt({ priceInr: PLANS.starter.monthly, trialDays: site.trialDays, supportEmail: site.supportEmail }) }] },
    contents: [{ role: "user", parts: [{ text: question }] }],
    // Generous output budget: some Gemini models spend part of it on internal reasoning.
    generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
  });
  // One quick retry for rate limits and temporary overload.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(8000),
      });
      if (res.status === 429 || res.status >= 500) {
        console.error("guide ai: gemini returned", res.status, "attempt", attempt + 1);
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
        return null;
      }
      if (!res.ok) {
        console.error("guide ai: gemini returned", res.status, (await res.text()).slice(0, 300));
        return null;
      }
      const data = (await res.json()) as {
        candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
        promptFeedback?: { blockReason?: string };
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
      if (!text) console.error("guide ai: empty reply", data.candidates?.[0]?.finishReason, data.promptFeedback?.blockReason);
      return text ? cleanGuideReply(text) : null;
    } catch (e) {
      console.error("guide ai failed", (e as Error).message);
      return null;
    }
  }
  return null;
}
