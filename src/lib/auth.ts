import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL!,
  import.meta.env.VITE_SUPABASE_ANON_KEY!
);

export async function bearer() {
  const { data } = await supabase.auth.getSession();
  const token =
    data.session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY!;
  return `Bearer ${token}`;
}

// Helper for API client
export async function getAuthHeader() {
  try { return { Authorization: await bearer() }; } catch { return { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` }; }
}

export async function getActiveOrgId() {
  const { data, error } = await supabase
    .from("user_organizations")
    .select("organization_id")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.organization_id ?? null;
}

// Admin detection for development
export const isAdmin = import.meta.env.DEV && !!import.meta.env.VITE_EDGE_ADMIN_TOKEN;
