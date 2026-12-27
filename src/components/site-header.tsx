import Link from "next/link";
import { AgentsDialog } from "@/components/agents-dialog";
import { HeaderAccount } from "@/components/header-account";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE_NAME } from "@/lib/brand";

// No cookies or session here: the header is the same for everyone, so pages can be cached.
// The account slot fills in from the browser (HeaderAccount).
export function SiteHeader() {
  return (
    <header className="flex w-full items-center justify-between gap-2 px-3 py-3 sm:px-5">
      {/* The home page has the logo at full width right below, so the small one steps aside there. */}
      <Link href="/" aria-label={`${SITE_NAME} home`} className="flex min-h-11 items-center rounded-full px-1 in-[:root:has([data-arrival])]:hidden">
        <Logo className="h-8 w-auto dark:text-lime" />
      </Link>
      <Link href="/collections" className="hidden min-h-11 items-center rounded-full px-3 text-[15px] font-bold underline-offset-4 hover:underline in-[:root:has([data-arrival])]:inline-flex">
        Collections
      </Link>
      <div className="flex items-center gap-1">
        <nav aria-label="For agents" className="hidden items-center md:flex">
          <AgentsDialog />
        </nav>
        <HeaderAccount />
        <ThemeToggle />
      </div>
    </header>
  );
}
