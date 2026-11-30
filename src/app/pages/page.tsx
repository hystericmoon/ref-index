import { redirect } from "next/navigation";
import { PAGE_PATTERN_IDS, PAGE_TYPE_IDS } from "@/lib/page-types";

/** The page list now lives on the home page as its Pages tab; old links and /llms.txt still land there. */
export default async function PagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const one = (k: string) => (typeof params[k] === "string" ? params[k] : "");
  const q = new URLSearchParams({ show: "pages" });
  if (PAGE_TYPE_IDS.has(one("type"))) q.set("type", one("type"));
  if (PAGE_PATTERN_IDS.has(one("pattern"))) q.set("pattern", one("pattern"));
  redirect(`/?${q}`);
}
