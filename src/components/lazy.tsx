"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Pieces most visitors never use load on their own, after the page, instead of with it.

const Toaster = dynamic(() => import("@/components/ui/sonner").then((m) => m.Toaster), { ssr: false });

/** Toasts only follow an action, so the toaster joins once the browser is idle, not during the first paint. */
export function LazyToaster() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const go = () => setReady(true);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(go, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(go, 1500);
    return () => clearTimeout(t);
  }, []);
  return ready ? <Toaster /> : null;
}

/** Only signed-in visitors see the account menu, so its dropdown code stays out of everyone else's download. */
export const LazyAccountMenu = dynamic(() => import("@/components/account-menu").then((m) => m.AccountMenu));
