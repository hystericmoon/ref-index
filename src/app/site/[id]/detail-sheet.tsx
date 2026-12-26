"use client";

import { Maximize2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useCallback, useState, type ReactNode } from "react";
import { insetFromTile, lastTile, rememberTile } from "@/lib/tile-origin";

const EXIT_MS = 470;

/** What had focus on the page behind the panel, kept while "Similar sites" or "Next site" swaps one panel for the next. */
let lastOpener: HTMLElement | null = null;

/** The site after this one on the wall behind the panel, if it came from there. */
function nextOnWall(id: string) {
  const here = document.querySelector(`main li a[href="/site/${id}"]`)?.closest("li");
  return here?.nextElementSibling?.querySelector<HTMLAnchorElement>('a[href^="/site/"]') ?? null;
}

/**
 * A site's detail page as a panel that opens out of the shape that was pressed. Closing it (×, Esc,
 * the backdrop or the Back button) shuts it back into that shape and returns to the list as it was:
 * filters, loaded cards and scroll. Always black, whatever the page's colour, so the site stands out.
 */
export function DetailSheet({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  // The card link that opened the panel isn't a Dialog.Trigger, so Radix can't hand focus back to it.
  // Read before the dialog moves focus into itself.
  const [opener] = useState(() => {
    if (typeof document === "undefined") return null;
    const el = document.activeElement as HTMLElement | null;
    if (!el?.closest('[role="dialog"]')) lastOpener = el;
    return lastOpener;
  });

  const aim = useCallback((el: HTMLElement | null) => {
    const from = el && insetFromTile(el);
    if (from) el.style.setProperty("--from", from);
    else el?.style.removeProperty("--from");
  }, []);
  // Runs as the panel is added to the page, before it is first painted.
  const attach = useCallback(
    (el: HTMLElement | null) => {
      aim(el);
      setPanel(el);
    },
    [aim],
  );

  function close() {
    aim(panel);
    setOpen(false);
    window.setTimeout(() => router.back(), EXIT_MS);
  }

  function next() {
    const link = nextOnWall(id);
    if (!link) return close();
    rememberTile(link);
    lastOpener = link;
    router.replace(link.getAttribute("href")!, { scroll: false });
  }

  return (
    <Dialog.Root open={open} onOpenChange={(value) => !value && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-400 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-500" />
        <Dialog.Content
          ref={attach}
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            const back = lastTile()?.el.querySelector<HTMLElement>("a") ?? opener;
            if (back?.isConnected && back !== document.body) {
              e.preventDefault();
              back.focus({ preventScroll: true });
            }
          }}
          className="site-panel dark fixed inset-1.5 z-50 flex flex-col overflow-hidden rounded-lg bg-background text-foreground outline-none sm:inset-2.5"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 py-2 pr-2 pl-5">
            <Dialog.Title className="min-w-0 truncate font-bold">{title}</Dialog.Title>
            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={next} className="min-h-11 rounded-full bg-secondary px-5 text-[15px] font-bold transition-[background-color,color,scale] duration-200 hover:bg-white hover:text-ink active:scale-95">
                Next<span className="sr-only sm:not-sr-only"> site</span>
              </button>
              <a href={`/site/${id}`} className="inline-flex size-11 items-center justify-center rounded-full bg-secondary transition-colors duration-200 hover:bg-white hover:text-ink">
                <Maximize2 className="size-4" strokeWidth={3} aria-hidden="true" />
                <span className="sr-only">Open as a full page</span>
              </a>
              <Dialog.Close className="x-turn inline-flex size-11 items-center justify-center rounded-full bg-tomato text-ink">
                <X className="size-6" strokeWidth={3.5} aria-hidden="true" />
                <span className="sr-only">Close and go back</span>
              </Dialog.Close>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain">
            <div className="flex w-full flex-col gap-12 px-2 pb-16 sm:gap-16 sm:px-2.5">{children}</div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
