"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

let supabase;

export function createSupabaseBrowserClient() {
  if (!supabase) {
    const { url, publishableKey } = getSupabaseConfig();
    supabase = createBrowserClient(url, publishableKey, {
      db: { schema: "frigomark" },
    });
  }

  return supabase;
}
