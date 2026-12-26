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
    <header className="mx-auto flex w-full max-w-[100rem] items-center justify-between gap-2 px-4 py-4 sm:px-6 lg:px-10">
      <Link
        href="/"
        aria-label={`${SITE_NAME} home`}
        className="flex min-h-11 items-center rounded-full"
      >
        <Logo className="h-7 w-auto" />
      </Link>
      <div className="flex items-center gap-1">
        <nav aria-label="For agents" className="mr-1 hidden items-center gap-1 md:flex">
          <AgentsDialog />
        </nav>
        <ThemeToggle />
        <HeaderAccount />
      </div>
    </header>
  );
}
