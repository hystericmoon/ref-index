"use server";

import { getCurrentUser } from "@/lib/auth";
import { isEditor } from "@/lib/db/showcase";
import { createClient } from "@/lib/supabase/server";

/** The signed-in visitor for the header's account slot, or null. Called from the browser, so pages can stay cached. */
export async function currentAccount(): Promise<{ email: string | null; editor: boolean } | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return { email: user.email, editor: await isEditor(await createClient()) };
}
