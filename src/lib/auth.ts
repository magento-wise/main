import { createClient } from "@supabase/supabase-js";

// Check if environment variables are available
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create a dummy client if environment variables are missing
let supabase: any;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Missing Supabase environment variables:", {
    VITE_SUPABASE_URL: !!supabaseUrl,
    VITE_SUPABASE_ANON_KEY: !!supabaseAnonKey
  });
  
  // Create a dummy client that won't crash the app
  supabase = {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } })
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          limit: () => ({
            maybeSingle: async () => ({ data: null, error: null })
          })
        })
      })
    })
  };
} else {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
}

export { supabase };

export async function bearer() {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token ?? supabaseAnonKey;
    return `Bearer ${token}`;
  } catch (error) {
    console.error("Error getting bearer token:", error);
    return `Bearer ${supabaseAnonKey || "placeholder-key"}`;
  }
}

// Helper for API client
export async function getAuthHeader() {
  try { 
    return { Authorization: await bearer() }; 
  } catch (error) {
    console.error("Error getting auth header:", error);
    return { Authorization: `Bearer ${supabaseAnonKey || "placeholder-key"}` }; 
  }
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
