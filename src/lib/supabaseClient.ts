import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

export function getSupabaseClient() {
  if (_client) return _client;
  const url = import.meta.env.VITE_SUPABASE_URL as string;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
  _client = createClient(url, key, {
    realtime: { params: { eventsPerSecond: 2 } },
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return _client;
}


