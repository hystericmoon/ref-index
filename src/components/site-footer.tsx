import Link from "next/link";
import { AgentsDialog } from "@/components/agents-dialog";
import { Logo } from "@/components/logo";

const LINK = "inline-flex min-h-11 items-center text-lg font-bold underline-offset-4 hover:underline";

export function SiteFooter() {
  return (
    <footer className="mt-16 flex flex-col gap-10 overflow-hidden rounded-t-[2.5rem] bg-ink px-4 pt-10 text-white sm:rounded-t-[5rem] sm:px-10 sm:pt-16">
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-8 gap-y-1">
        <Link href="/collections" className={LINK}>
          Collections
        </Link>
        <Link href="/?show=resources" className={LINK}>
          Resources
        </Link>
        <Link href="/privacy" className={LINK}>
          Privacy
        </Link>
        <Link href="/terms" className={LINK}>
          Terms
        </Link>
        {/* The header has no room for it on phones, so the agents link lives here below the md breakpoint. */}
        <span className="md:hidden">
          <AgentsDialog className="h-11 px-0 text-lg text-white" />
        </span>
      </nav>
      {/* Cut off by the bottom of the page, like a shape that is still closing. */}
      <div data-roller-stop="" className="-mb-[5%]">
        <Logo className="w-full text-(--ground) dark:text-lime" />
      </div>
    </footer>
  );
}
