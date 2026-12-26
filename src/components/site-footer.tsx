import Link from "next/link";
import { AgentsDialog } from "@/components/agents-dialog";

const LINK = "inline-flex min-h-11 min-w-11 items-center justify-center px-1 hover:text-foreground focus-visible:outline-2";

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border-t px-4 py-4 text-sm text-muted-foreground">
      {/* The header has no room for it on phones, so the agents link lives here below the md breakpoint. */}
      <nav aria-label="For agents" className="md:hidden">
        <AgentsDialog />
      </nav>
      <Link href="/collections" className={LINK}>
        Collections
      </Link>
      <Link href="/privacy" className={LINK}>
        Privacy
      </Link>
      <Link href="/terms" className={LINK}>
        Terms
      </Link>
    </footer>
  );
}
