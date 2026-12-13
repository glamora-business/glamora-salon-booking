import { NextResponse } from "next/server";
import { allowRequest, askGemini, isGuideAiConfigured } from "@/lib/guide-ai";

export const runtime = "nodejs";

// `fallback: true` tells the widget to use the curated, offline guide instead.
export async function POST(req: Request) {
  if (!isGuideAiConfigured()) return NextResponse.json({ fallback: true });
  let question = "";
  try {
    const body = (await req.json()) as { message?: unknown };
    question = typeof body.message === "string" ? body.message.trim() : "";
  } catch {
    return NextResponse.json({ fallback: true }, { status: 400 });
  }
  if (question.length < 2 || question.length > 300) return NextResponse.json({ fallback: true }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowRequest(ip)) return NextResponse.json({ fallback: true, limited: true }, { status: 429 });

  const reply = await askGemini(question);
  return reply ? NextResponse.json({ reply }) : NextResponse.json({ fallback: true });
}
