import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
/**
 * Cliente de Supabase sin cookies ni sesión, para datos públicos. A diferencia
 * del de `server.ts`, se puede usar dentro de `"use cache"`.
 */
export function createPublicClient(): SupabaseClient<Database> {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
