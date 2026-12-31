"use client";

import { useRef } from "react";
import { SelectDropdown } from "@/components/filter-dropdown";
import { Chip, Watchers } from "@/components/motion";
import { SearchField } from "@/components/search-field";
import { useWall, WallFill } from "@/components/wall";
import { RESOURCES } from "@/lib/resource-list";
import { PRICE_LABEL, RESOURCE_TYPES, resourceTypeLabel, type Resource } from "@/lib/resources";
import { shapeProps } from "@/lib/shapes";
import { cn, hostOf } from "@/lib/utils";
import { ViewToggle } from "./view-toggle";

const HINTS = ["Try gradients", "Try icons", "Try footer", "Try React"];

/** Lower case without accents, so "pokemon" finds "Pokémon". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Each entry with the text a search looks through. */
const ENTRIES = RESOURCES.map((r) => ({
  r,
  text: fold([r.name, r.note, hostOf(r.url), ...r.tags, resourceTypeLabel(r.type), r.price && PRICE_LABEL[r.price]].filter(Boolean).join(" ")),
}));

const TYPES = RESOURCE_TYPES.map((t) => ({ ...t, count: RESOURCES.filter((r) => r.type === t.id).length }));

const LABEL = "rounded-full px-2.5 py-0.5 text-sm";

export type ResourcesPanelProps = {
  q: string;
  onQ: (q: string) => void;
  type: string;
  onType: (id: string) => void;
  free: boolean;
  onFree: (free: boolean) => void;
  plain: boolean;
  onPlain: (plain: boolean) => void;
};

/**
 * Sites that help you design, in one list. It is all in the browser, so filtering is instant. The filters
 * live in the parent so the address bar can follow them.
 */
export function ResourcesPanel({
  q,
  onQ,
  type,
  onType,
  free,
  onFree,
  plain,
  onPlain,
}: ResourcesPanelProps) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  const shown = ENTRIES.filter(({ r, text }) => (!type || r.type === type) && (!free || r.price === "free") && words.every((w) => text.includes(w))).map((e) => e.r);
  const gridRef = useRef<HTMLUListElement>(null);
  useWall(gridRef, `${plain}:${shown.map((r) => r.url).join()}`, { rest: words.length ? 0.84 : type || free ? 0.4 : 0.1, shut: false, on: true });

  const freeChip = (
    <Chip on={free} onClick={() => onFree(!free)}>
      Free only
    </Chip>
  );

  return (
    <>
      <SearchField id="resources-q" label="Search design resources" value={q} onChange={onQ} hints={HINTS} />
      {/* Stays in view while the grid scrolls, except on very short screens where it would fill them. */}
      <div className="sticky top-0 z-30 -mx-3 bg-background px-3 py-2 sm:-mx-5 sm:px-5 [@media(max-height:500px)]:static">
        <div className="hidden items-start gap-3 sm:flex">
          <div role="group" aria-label="Type" className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            <Chip on={!type} onClick={() => onType("")}>
              All <span className="ml-1.5 text-sm">{RESOURCES.length}</span>
            </Chip>
            {TYPES.map((t) => (
              <Chip key={t.id} on={type === t.id} onClick={() => onType(type === t.id ? "" : t.id)}>
                {t.label} <span className="ml-1.5 text-sm">{t.count}</span>
              </Chip>
            ))}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5 lg:flex-row">
            {freeChip}
            <ViewToggle plain={plain} onChange={onPlain} />
          </div>
        </div>
        {/* Phones: one dropdown instead of a wall of chips, in one row that scrolls sideways. */}
        <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden">
          <SelectDropdown label="Type" value={type} onChange={onType} options={[{ id: "", label: "All" }, ...TYPES]} />
          {freeChip}
          <ViewToggle plain={plain} onChange={onPlain} />
        </div>
      </div>

      <p aria-live="polite" className="flex min-h-6 flex-wrap items-center gap-x-2 text-base tabular-nums">
        <span>
          <b className="font-bold">{shown.length}</b>
          {shown.length === RESOURCES.length ? "" : ` of ${RESOURCES.length}`} resources.
        </span>
        <span className="hidden sm:inline">Sites that help you design. Each opens in a new tab.</span>
      </p>

      {shown.length === 0 && (
        <Watchers>
          <p className="shout text-3xl sm:text-5xl">Nothing here but us</p>
          <p className="max-w-[44ch] text-lg">No resource matches that. Try a broader word, or clear the filters.</p>
        </Watchers>
      )}
      {/* Kept in the page when empty, so the wall's script stays attached to it. */}
      <ul ref={gridRef} hidden={!shown.length} className={plain ? "grid gap-x-3 gap-y-6 [grid-template-columns:repeat(auto-fill,minmax(17rem,1fr))]" : "wall"}>
        {shown.map((r, i) => (plain ? <PlainCard key={r.url} resource={r} eager={i < 4} /> : <ShapeCard key={r.url} resource={r} index={i} />))}
        {!plain && <WallFill />}
      </ul>
    </>
  );
}

function Picture({ image, eager, className }: { image: string; eager: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/resources/${image}.webp`} alt="" width={960} height={600} loading={eager ? "eager" : "lazy"} decoding="async" className={className} />;
}

function PlainCard({ resource: r, eager }: { resource: Resource; eager: boolean }) {
  return (
    <li className="min-w-0">
      <a href={r.url} target="_blank" rel="noopener" className="group flex h-full flex-col gap-2 rounded-lg">
        <span className="block aspect-[16/10] overflow-hidden rounded-lg bg-card text-card-foreground">
          {r.image ? (
            <Picture image={r.image} eager={eager} className="size-full object-cover object-top transition-transform duration-500 ease-snap group-hover:scale-105 motion-reduce:transition-none" />
          ) : (
            // The name is read once, from the line under the picture.
            <span aria-hidden="true" className="shout grid size-full place-items-center p-4 text-center text-4xl break-words">
              {r.name}
            </span>
          )}
        </span>
        <span className="flex items-baseline justify-between gap-3 px-1">
          <span className="min-w-0 text-lg font-bold break-words group-hover:underline">{r.name}</span>
          <span className="min-w-0 truncate text-sm text-muted-foreground">{hostOf(r.url)}</span>
        </span>
        <span className="px-1 text-[15px] text-pretty">{r.note}</span>
        <span className="flex flex-wrap gap-1.5 px-1">
          <span className={cn(LABEL, "bg-card font-medium text-card-foreground")}>{resourceTypeLabel(r.type)}</span>
          {r.price && <span className={cn(LABEL, "bg-primary font-bold text-primary-foreground")}>{PRICE_LABEL[r.price]}</span>}
          {r.tags.map((t) => (
            <span key={t} className={cn(LABEL, "bg-secondary text-secondary-foreground")}>
              {t}
            </span>
          ))}
        </span>
        <span className="sr-only">(opens in new tab)</span>
      </a>
    </li>
  );
}

function ShapeCard({ resource: r, index }: { resource: Resource; index: number }) {
  return (
    <li className="shape" {...shapeProps(index, { ground: "tools" })}>
      <a href={r.url} target="_blank" rel="noopener" aria-label={`${r.name}: ${r.note} (opens in new tab)`} className="shape-face">
        <span className="shape-slit">{r.image ? <Picture image={r.image} eager={index < 4} /> : <span className="shape-name">{r.name}</span>}</span>
        <span aria-hidden="true" className="shape-tag">
          {r.name}
        </span>
      </a>
    </li>
  );
}
