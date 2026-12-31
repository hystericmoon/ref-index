// The Resources section (/resources): sites that help you design, sorted by what you need them for.
// Categories and their groups are here; the entries are in resource-list.ts. Both are written by hand.
import { RESOURCES } from "./resource-list";

export type Resource = {
  name: string;
  url: string;
  /** One line on when to use it. */
  note: string;
  /** A group id from RESOURCE_CATEGORIES. */
  group: string;
  /** Free to use without paying, confirmed on its own site. Partly free sites don't count. */
  free?: true;
  /** File name in public/resources, without .webp. Missing when the site doesn't allow captures. */
  image?: string;
};

export type ResourceCategory = {
  slug: string;
  /** The page's heading and title. */
  title: string;
  /** Short name for links. */
  label: string;
  intro: string;
  groups: { id: string; label: string }[];
};

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  {
    slug: "inspiration-galleries",
    title: "Design inspiration galleries",
    label: "Inspiration",
    intro: "Other places to look when you need references. Pick by what you are stuck on: a whole page, one section, an app screen or a small detail.",
    groups: [
      { id: "whole-sites", label: "Whole websites" },
      { id: "sections", label: "Page sections and components" },
      { id: "styles", label: "One style at a time" },
      { id: "apps", label: "Apps and product screens" },
      { id: "details", label: "Motion and small details" },
      { id: "branding", label: "Logos, branding and portfolios" },
    ],
  },
  {
    slug: "ui-kits",
    title: "UI kits and component libraries",
    label: "UI kits",
    intro: "Ready-made parts for building interfaces, from full component sets to a single animated button. Most are for React and Tailwind CSS.",
    groups: [
      { id: "components", label: "Component libraries" },
      { id: "effects", label: "Animation and effects" },
      { id: "special", label: "Charts, maps, email and players" },
      { id: "systems", label: "Design systems and kits" },
    ],
  },
  {
    slug: "icons-and-fonts",
    title: "Icons and fonts",
    label: "Icons and fonts",
    intro: "Icon sets, typefaces and tools for choosing type. Check each licence before you use one in client work.",
    groups: [
      { id: "icons", label: "Icons and symbols" },
      { id: "fonts", label: "Fonts" },
      { id: "font-tools", label: "Font tools" },
    ],
  },
  {
    slug: "illustrations-and-gradients",
    title: "Illustrations, gradients and backgrounds",
    label: "Illustrations and gradients",
    intro: "Drawings, 3D shapes, pictures and backgrounds to fill a page, plus tools for making your own.",
    groups: [
      { id: "illustrations", label: "Illustrations" },
      { id: "images", label: "3D and pictures" },
      { id: "gradients", label: "Gradients and backgrounds" },
    ],
  },
  {
    slug: "design-tools",
    title: "Design tools",
    label: "Design tools",
    intro: "Small tools that save time: mockups, image work, writing, checklists, and helpers for designing with AI.",
    groups: [
      { id: "mockups", label: "Mockups, images and motion" },
      { id: "ai", label: "Designing with AI" },
      { id: "writing", label: "Words, checks and shortcuts" },
      { id: "directories", label: "More tool lists" },
    ],
  },
];

export const findResourceCategory = (slug: string) => RESOURCE_CATEGORIES.find((c) => c.slug === slug);

/** A category's entries, in the order of its groups. */
export const resourcesIn = (category: ResourceCategory) => category.groups.flatMap((g) => RESOURCES.filter((r) => r.group === g.id));
