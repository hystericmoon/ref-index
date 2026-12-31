"use client";

import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { FlipText, Star } from "@/components/motion";

/** The big search box at the top of a list. The hints are what it suggests while empty, one after another. */
export function SearchField({ id, label, value, onChange, hints, busy = false }: { id: string; label: string; value: string; onChange: (v: string) => void; hints: string[]; busy?: boolean }) {
  const [hint, setHint] = useState(0);
  useEffect(() => {
    if (value || hints.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => !document.hidden && setHint((h) => h + 1), 2800);
    return () => window.clearInterval(t);
  }, [value, hints]);
  return (
    <div className="relative flex h-16 items-center gap-3 rounded-full bg-foreground pr-2 pl-5 text-background transition-[border-radius] duration-500 ease-snap focus-within:rounded-2xl has-[input:focus-visible]:outline-4 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-foreground motion-reduce:transition-none sm:h-24 sm:gap-5 sm:pr-4 sm:pl-9">
      {busy ? <Star className="star-spin size-6 shrink-0 sm:size-9" /> : <Search className="size-6 shrink-0 sm:size-9" strokeWidth={3} aria-hidden="true" />}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative h-full min-w-0 flex-1">
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className="size-full bg-transparent font-display text-[1.375rem] outline-none sm:text-5xl [&::-webkit-search-cancel-button]:hidden"
        />
        {!value && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center overflow-hidden font-display text-[1.375rem] whitespace-nowrap opacity-70 sm:text-5xl">
            <FlipText text={hints[hint % hints.length]} />
          </span>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            document.getElementById(id)?.focus();
          }}
          aria-label="Clear search"
          className="x-turn grid size-12 shrink-0 place-items-center rounded-full bg-background text-foreground outline-offset-[-5px] outline-foreground sm:size-16"
        >
          <X className="size-6 sm:size-8" strokeWidth={3} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
