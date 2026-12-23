import { formatDate, formatGiftCode, formatINR } from "@app/core";
import { site } from "@/config/site";
import { esc, sendEmail } from "@/lib/email";
import { createServiceClient } from "@/lib/supabase/server";

/** Sends the card to the recipient and a receipt to the buyer. Never throws into the payment flow. */
export async function sendGiftCardEmails(orderId: string) {
  try {
    const db = createServiceClient();
    const { data } = await db
      .from("gift_cards")
      .select("code, amount, expires_at, recipient_name, recipient_email, message, buyer:profiles!gift_cards_buyer_id_fkey(full_name, email)")
      .eq("order_id", orderId)
      .maybeSingle();
    if (!data) return;
    const card = data as unknown as {
      code: string;
      amount: number;
      expires_at: string;
      recipient_name: string | null;
      recipient_email: string | null;
      message: string | null;
      buyer: { full_name: string | null; email: string | null } | null;
    };
    const amount = formatINR(Number(card.amount));
    const until = formatDate(card.expires_at, { day: "numeric", month: "long", year: "numeric" });
    const from = esc(card.buyer?.full_name || "A friend");
    if (card.recipient_email) {
      await sendEmail({
        to: card.recipient_email,
        subject: `${card.buyer?.full_name || "A friend"} sent you a ${site.name} gift card`,
        html: `<p>Hi ${esc(card.recipient_name || "there")},</p>
          <p>${from} sent you a <strong>${esc(amount)}</strong> ${esc(site.name)} gift card${card.message ? `:</p><blockquote style="margin:0 0 12px;padding-left:12px;border-left:3px solid #ddd">${esc(card.message)}</blockquote>` : ".</p>"}
          <p style="font-size:22px;font-weight:800;letter-spacing:2px">${esc(formatGiftCode(card.code))}</p>
          <p>Add it to your wallet at <a href="${site.url}/account/wallet">${site.url}/account/wallet</a> and spend it on your next booking. Valid until ${esc(until)}.</p>`,
      });
    }
    if (card.buyer?.email) {
      await sendEmail({
        to: card.buyer.email,
        subject: `Your ${site.name} gift card for ${card.recipient_name || "your friend"}`,
        html: `<p>Thanks for your purchase. Your ${esc(amount)} gift card${card.recipient_email ? ` was emailed to ${esc(card.recipient_email)}` : " is ready"}.</p>
          <p>You can find the code any time under <a href="${site.url}/account/wallet">your wallet</a>. Valid until ${esc(until)}.</p>`,
      });
    }
  } catch (e) {
    console.error("gift card email failed", e);
  }
}
