"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { currentAccount } from "@/app/auth/account";
import { LazyAccountMenu } from "@/components/lazy";
import { Button } from "@/components/ui/button";

/** A Supabase session cookie is present (it may still be expired; the server decides). */
export const mightBeSignedIn = () => /(?:^|; )sb-[^=]*-auth-token/.test(document.cookie);

type Account = { email: string | null; editor: boolean };

/**
 * Sign in, or the account menu. Decided in the browser so every page can be served from the cache.
 * Signed-out visitors (most of them) never call the server; the check reruns on navigation so
 * signing in or out shows at once.
 */
export function HeaderAccount() {
  const pathname = usePathname();
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    let live = true;
    // No cookie: signed out (or just signed out), no server call needed.
    const lookup = mightBeSignedIn() ? currentAccount() : Promise.resolve(null);
    lookup.then(
      (a) => live && setAccount(a),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [pathname]);

  if (account) return <LazyAccountMenu email={account.email} editor={account.editor} />;
  return (
    <Button asChild variant="ghost" className="h-11 px-4">
      <Link href="/sign-in">Sign in</Link>
    </Button>
  );
}
