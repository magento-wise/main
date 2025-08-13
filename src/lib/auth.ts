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
