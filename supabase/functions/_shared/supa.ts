import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const url = Deno.env.get("EDGE_SUPABASE_URL") ?? Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

export const supaAdmin = createClient(
  url,
  serviceKey,
  { auth: { persistSession: false } }
);

export function getAdminClient() {
  return supaAdmin;
}
