import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border-t px-4 py-4 text-sm text-muted-foreground">
      <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:outline-2">
        Privacy
      </Link>
      <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:outline-2">
        Terms
      </Link>
    </footer>
  );
}
