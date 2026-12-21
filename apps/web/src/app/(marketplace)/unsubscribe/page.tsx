import { Card } from "@/components/ui";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";
import { UnsubscribeForm } from "./unsubscribe-form";

export const metadata = { title: "Stop messages", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  const clientId = verifyUnsubscribeToken(t);
  let salon: string | null = null;
  if (clientId) {
    const { data } = await createServiceClient().from("clients").select("business:businesses(name)").eq("id", clientId).maybeSingle();
    salon = (data as unknown as { business: { name: string } | null } | null)?.business?.name ?? null;
  }
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card className="p-6 text-center">
        {clientId ? (
          <>
            <h1 className="text-xl font-bold">Stop these messages?</h1>
            <p className="mt-2 text-sm text-neutral-600">{salon ? `You will no longer get win-back and birthday emails from ${salon}.` : "You will no longer get these emails."} Booking confirmations and reminders for your appointments are not affected.</p>
            <UnsubscribeForm token={t!} />
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold">This link is not valid</h1>
            <p className="mt-2 text-sm text-neutral-600">It may be incomplete. Use the link from the latest email, or contact the salon.</p>
          </>
        )}
      </Card>
    </div>
  );
}
