import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// The prototype does not ship generated database types. Pin the schema type to
// an untyped shape so table names, inserts and RPC calls remain ergonomic.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UntypedClient = SupabaseClient<any, "public", any>;

let browserClient: UntypedClient | null = null;

export function supabase(): UntypedClient {
  if (!browserClient) {
    browserClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }) as unknown as UntypedClient;
  }
  return browserClient;
}
