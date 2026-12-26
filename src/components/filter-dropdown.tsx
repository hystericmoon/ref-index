"use client";

import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Phone filters: one pill per filter that opens a list, instead of rows of chips.
// Single choice: a radio list (onChange) or a list of links (href on each option, for server pages).
// Several choices: a checkbox list that stays open while you tick items.

const TRIGGER =
  "inline-flex min-h-11 max-w-full shrink-0 items-center gap-2 rounded-full bg-card px-4 text-[15px] font-medium whitespace-nowrap text-card-foreground transition-[background-color,color,scale] duration-200 active:scale-95 data-[state=open]:bg-foreground data-[state=open]:text-background";
// Lists open downward from the sticky toolbar and never run past the bottom of the screen.
const CONTENT =
  "max-h-[min(60vh,var(--radix-dropdown-menu-content-available-height))] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain p-1.5";
const CONTENT_PROPS = { align: "start", side: "bottom", collisionPadding: 12 } as const;
const ITEM = "min-h-11 cursor-pointer rounded-lg pr-3 pl-8 text-sm";

export type Option = { id: string; label: string; href?: string; hint?: string };

export function SelectDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange?: (id: string) => void;
}) {
  const current = options.find((o) => o.id === value);
  const picked = value && current ? current.label : "All";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={TRIGGER}>
        <span>{label}:</span>
        <span className="truncate font-bold">{picked}</span>
        <ChevronDown className="size-4 shrink-0 transition-[rotate] duration-300 ease-snap in-data-[state=open]:rotate-180 motion-reduce:transition-none" strokeWidth={3} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent {...CONTENT_PROPS} className={CONTENT}>
        {options.some((o) => o.href) ? (
          options.map((o) => (
            <DropdownMenuItem key={o.id || "all"} asChild className={ITEM}>
              <Link href={o.href ?? "#"} aria-current={o.id === value ? "true" : undefined} scroll={false}>
                {o.id === value && <Check className="absolute left-2 size-4" aria-hidden="true" />}
                {o.label}
                {o.hint && <span className="ml-auto text-xs text-muted-foreground">{o.hint}</span>}
              </Link>
            </DropdownMenuItem>
          ))
        ) : (
          <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange?.(v)}>
            {options.map((o) => (
              <DropdownMenuRadioItem key={o.id || "all"} value={o.id} className={ITEM}>
                {o.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MultiDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string[];
  options: Option[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={TRIGGER}>
        <span className={value.length ? "font-bold" : undefined}>{label}</span>
        {value.length > 0 && (
          <span className="inline-flex size-6 items-center justify-center rounded-full bg-tomato text-[13px] font-bold text-ink">
            {value.length}
            <span className="sr-only"> selected</span>
          </span>
        )}
        <ChevronDown className="size-4 shrink-0 transition-[rotate] duration-300 ease-snap in-data-[state=open]:rotate-180 motion-reduce:transition-none" strokeWidth={3} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent {...CONTENT_PROPS} className={CONTENT}>
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Pick up to four. A site needs at least one of them.</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {options.map((o) => (
          <DropdownMenuCheckboxItem
            key={o.id}
            checked={value.includes(o.id)}
            // Keep the list open so several can be ticked in one go.
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={(on) => onChange(on ? [...value, o.id] : value.filter((v) => v !== o.id))}
            className={ITEM}
          >
            {o.label}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuItem className="sticky bottom-0 mt-1 min-h-11 cursor-pointer justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground focus:bg-primary/90 focus:text-primary-foreground">
          Done
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
