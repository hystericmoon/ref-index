import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/db/types";
import { supabaseKey, supabaseUrl } from "./env";

/** Paths that need a signed-in user. */
const PROTECTED = ["/library", "/curate"];

/**
 * Refreshes the Supabase session cookie on every request that has one, and sends signed-out
 * visitors on protected paths to /sign-in, remembering where they were going.
 */
export async function updateSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const toSignIn = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  };

  // No session cookie means nobody is signed in: skip the Supabase check (most visitors, most requests).
  const hasSession = request.cookies.getAll().some((c) => /^sb-.*-auth-token/.test(c.name));
  if (!hasSession) return isProtected ? toSignIn() : NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Don't run code between createServerClient and getClaims: it validates and refreshes the session.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (isProtected && !signedIn) {
    const redirect = toSignIn();
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  return response;
}
