import { Logo } from "@/components/logo";
import { SetupNotice } from "@/components/setup-notice";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col">
        <SetupNotice />
        <div className="flex items-center justify-between p-6">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">{children}</div>
      </div>
      <div
        className="hidden bg-cover bg-center lg:block"
        style={{ backgroundImage: "url(https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1400&q=80)" }}
      />
    </div>
  );
}
