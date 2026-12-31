// The Resources tab (/?show=resources): sites that help you design, in one list. Types are here; the
// entries are in resource-list.ts, which only the tab itself loads. Both are written by hand.

export type ResourcePrice = "free" | "mixed" | "paid";

export type Resource = {
  name: string;
  url: string;
  /** One line on when to use it. */
  note: string;
  /** An id from RESOURCE_TYPES. */
  type: string;
  /** What it works with or holds, for the card and for search. */
  tags: string[];
  /** Only when its own site says so. Free means all of it. */
  price?: ResourcePrice;
  /** File name in public/resources, without .webp. Missing when the site doesn't allow captures. */
  image?: string;
};

export const RESOURCE_TYPES: { id: string; label: string }[] = [
  { id: "inspiration", label: "Inspiration" },
  { id: "sections", label: "Sections and apps" },
  { id: "components", label: "Components" },
  { id: "motion", label: "Motion and effects" },
  { id: "icons", label: "Icons" },
  { id: "fonts", label: "Fonts" },
  { id: "illustrations", label: "Illustrations and 3D" },
  { id: "backgrounds", label: "Backgrounds" },
  { id: "ai", label: "AI helpers" },
  { id: "tools", label: "Handy tools" },
];

export const RESOURCE_TYPE_IDS = new Set(RESOURCE_TYPES.map((t) => t.id));
export const resourceTypeLabel = (id: string) => RESOURCE_TYPES.find((t) => t.id === id)?.label;
export const PRICE_LABEL: Record<ResourcePrice, string> = { free: "Free", mixed: "Free and paid", paid: "Paid" };
