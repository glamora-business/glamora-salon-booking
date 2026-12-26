import { birthdayMessage, formatDate, upcomingBirthdays, whatsappChatUrl, type BirthdayClient } from "@app/core";
import { Cake, MessageCircle } from "lucide-react";
import Link from "next/link";
import { buttonClass, Card } from "@/components/ui";

/** Clients with a birthday in the next seven days, each with a prefilled WhatsApp greeting. Renders nothing when there are none. */
export function BirthdaysCard({ clients, today, salonName }: { clients: BirthdayClient[]; today: string; salonName: string }) {
  const rows = upcomingBirthdays(clients, today, 7);
  if (!rows.length) return null;
  return (
    <Card className="mt-6 p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Cake className="h-5 w-5 text-brand-600" aria-hidden /> Birthdays this week
      </h2>
      <ul className="mt-3 divide-y divide-neutral-200">
        {rows.map((r) => {
          const wa = whatsappChatUrl(r.client.phone, birthdayMessage(r.client.full_name, salonName));
          return (
            <li key={r.client.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Link href={`/business/clients/${r.client.id}`} className="truncate text-sm font-medium hover:underline">
                  {r.client.full_name}
                </Link>
                <p className="text-xs text-neutral-500">
                  {r.daysAway === 0 ? "Today" : r.daysAway === 1 ? "Tomorrow" : formatDate(`${r.date}T00:00:00+05:30`, { weekday: "long", day: "numeric", month: "short" })}
                </p>
              </div>
              {wa && (
                <a href={wa} target="_blank" rel="noopener" className={buttonClass("outline", "sm")}>
                  <MessageCircle className="h-4 w-4" aria-hidden /> Wish on WhatsApp
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
