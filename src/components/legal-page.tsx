import type { ReactNode } from "react";

// Shared layout for the privacy policy and terms pages.
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-8 pb-12 text-lg">
      <h1 className="shout text-[2.75rem] sm:text-7xl">{title}</h1>
      <p className="mt-2 text-base text-muted-foreground">Last updated: {updated}</p>
      <div className="mt-8 space-y-8 leading-relaxed [&_h2]:mb-2 [&_h2]:text-2xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
