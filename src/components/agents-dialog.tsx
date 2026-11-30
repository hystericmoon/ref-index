"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SITE_NAME } from "@/lib/brand";

/** Plain-text instructions for AI agents that open the site: how to search without scraping the gallery. */
export function AgentsDialog({ className }: { className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className={className ?? "h-11 px-3.5 text-muted-foreground hover:text-foreground"}>
          For AI agents
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto overscroll-contain sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>For AI agents: find references for a project</DialogTitle>
          <DialogDescription>
            {SITE_NAME} is free to read by script or agent. To pick the best-suited designs for a project:
          </DialogDescription>
        </DialogHeader>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            Search:{" "}
            <code className="break-all">
              https://ref-index.vercel.app/showcase.json?q=dark+minimal&amp;style=dark,minimal&amp;category=portfolio&amp;view=all
            </code>{" "}
            (JSON, 120 per page; parameters q, style, category, medium, view, kind=website|tools, offset).
          </li>
          <li>
            Read the design note of the best 3 to 5 matches: <code className="break-all">https://ref-index.vercel.app/site/{"{id}"}.md</code> (palette, type,
            layout, motion).
          </li>
          <li>Look at the screenshots linked from each result, then link back to the site&apos;s own URL when you cite it.</li>
        </ol>
        <p className="text-sm text-muted-foreground">
          Full instructions, tag lists and every endpoint:{" "}
          <a className="underline underline-offset-4" href="/llms.txt">
            /llms.txt
          </a>
          .
        </p>
      </DialogContent>
    </Dialog>
  );
}
