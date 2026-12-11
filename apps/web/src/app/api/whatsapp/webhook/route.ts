import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyWhatsAppSignature } from "@/lib/whatsapp";

// Meta → WhatsApp → Configuration → Webhook: callback URL https://YOUR-DOMAIN/api/whatsapp/webhook,
// verify token = WHATSAPP_VERIFY_TOKEN, subscribe to the "messages" field (delivery receipts).

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === token) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

type Status = { id: string; status: "sent" | "delivered" | "read" | "failed"; errors?: { title?: string }[] };

const rank = { sent: 1, delivered: 2, read: 3, failed: 0 } as const;

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!verifyWhatsAppSignature(raw, request.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  const body = JSON.parse(raw) as { entry?: { changes?: { value?: { statuses?: Status[] } }[] }[] };
  const statuses = (body.entry ?? []).flatMap((e) => (e.changes ?? []).flatMap((c) => c.value?.statuses ?? []));
  const db = createServiceClient();
  for (const s of statuses) {
    if (!(s.status in rank)) continue;
    const { data: row } = await db.from("message_log").select("id, status").eq("provider_message_id", s.id).maybeSingle();
    if (!row) continue;
    // Receipts can arrive out of order: never move from "read" back to "delivered".
    if (s.status !== "failed" && rank[row.status as keyof typeof rank] >= rank[s.status]) continue;
    await db
      .from("message_log")
      .update({ status: s.status, error: s.status === "failed" ? (s.errors?.[0]?.title ?? "delivery failed") : null, updated_at: new Date().toISOString() })
      .eq("id", row.id);
  }
  return NextResponse.json({ ok: true });
}
