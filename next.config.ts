import type { NextConfig } from "next";

// The resources had their own pages until they became a tab on the home page. Exact paths only:
// /resources/*.webp are the pictures.
const OLD_RESOURCE_PAGES = [
  ["", ""],
  ["/inspiration-galleries", "&type=inspiration"],
  ["/ui-kits", "&type=components"],
  ["/icons-and-fonts", "&type=icons"],
  ["/illustrations-and-gradients", "&type=illustrations"],
  ["/design-tools", "&type=tools"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return OLD_RESOURCE_PAGES.map(([path, filter]) => ({ source: `/resources${path}`, destination: `/?show=resources${filter}`, permanent: true }));
  },
  async rewrites() {
    // /site/{id}.md is a site's design note as Markdown (the app route is /site/{id}/md).
    return [{ source: "/site/:id([0-9a-f-]{36}).md", destination: "/site/:id/md" }];
  },
};

export default nextConfig;
