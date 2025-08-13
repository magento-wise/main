import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, okCors, jsonCors } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return okCors();

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return jsonCors({ error: "Authorization required" }, 401);

  const supa = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const url = new URL(req.url);

  if (req.method === "GET") {
    const orgId = url.searchParams.get("orgId");
    const status = url.searchParams.get("status");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const offset = parseInt(url.searchParams.get("offset") || "0");
    if (!orgId) return jsonCors({ error: "orgId required" }, 400);

    let query = supa
      .from("youtube_org_videos")
      .select(`
        *,
        youtube_video_master (
          video_id, channel_id, title, description, 
          thumbnail_url, published_at, duration_seconds, tags
        )
      `)
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) return jsonCors({ error: error.message }, 500);

    const { data: statsRows } = await supa
      .from("youtube_org_videos")
      .select("status")
      .eq("organization_id", orgId);
    const stats: Record<string, number> =
      statsRows?.reduce((acc: Record<string, number>, r: any) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      }, {}) ?? {};

   return jsonCors({ data, pagination: { offset, limit }, stats });
 }

 if (req.method === "POST") {
   try {
     const { organization_id, video_id, requested_language } = await req.json();
     if (!organization_id || !video_id)
       return jsonCors({ error: "organization_id and video_id required" }, 400);
     const { data, error } = await supa
       .from("youtube_org_videos")
       .upsert([{ organization_id, video_id, requested_language, status: "pending" }], { onConflict: "organization_id,video_id" })
       .select()
       .single();
     if (error) return jsonCors({ error: error.message }, 500);
     return jsonCors(data);
   } catch {
     return jsonCors({ error: "Invalid request format" }, 400);
   }
 }

 return jsonCors({ error: "Method not allowed" }, 405);
});
