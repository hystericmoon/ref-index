import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Starting this function takes up to a second after a quiet spell, also in front of a stored page. So it only
  // runs for a visitor with a session cookie, and on the paths that need one (PROTECTED in lib/supabase/proxy.ts).
  matcher: [
    "/library/:path*",
    "/curate/:path*",
    // Everything except static assets, image files and the public showcase feed.
    {
      source: "/((?!_next/static|_next/image|favicon.ico|showcase\\.json|references\\.json|pages\\.json|llms\\.txt|robots\\.txt|sitemap\\.xml|designs\\.md|designs\\.zip|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|md)$).*)",
      has: [{ type: "header", key: "cookie", value: "(.*)sb-(.+)-auth-token(.*)" }],
    },
  ],
};
