import { WifiOff } from "lucide-react";
import { Logo } from "@/components/logo";

export const metadata = { title: "You are offline", robots: { index: false } };

export default function OfflinePage() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <Logo className="justify-center" />
        <WifiOff className="mx-auto mt-10 h-10 w-10 text-neutral-400" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">You are offline</h1>
        <p className="mt-2 max-w-sm text-neutral-600">Check your connection and try again. Your bookings are safe and will load as soon as you are back online.</p>
      </div>
    </div>
  );
}
