import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return new Response(
      JSON.stringify({ error: "GET only" }),
      { status: 405, headers: { ...corsHeaders, "content-type": "application/json" } }
    );
  }

  try {
    const url = new URL(req.url);
    const orgId = url.searchParams.get("orgId");
    const status = url.searchParams.get("status");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    const offset = parseInt(url.searchParams.get("offset") || "0");

    if (!orgId) {
      return new Response(
        JSON.stringify({ error: "Missing orgId" }),
        { status: 400, headers: { ...corsHeaders, "content-type": "application/json" } }
      );
    }

    // Query youtube_org_videos with joins
    let query = supabase
      .from("youtube_org_videos")
      .select(`
        *,
        youtube_video_master (
          video_id,
          title,
          description,
          url,
          thumbnail_url,
          published_at,
          channel_id,
          channel_name
        )
      `)
      .eq("organization_id", orgId)
      .range(offset, offset + limit - 1)
      .order("created_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Error querying org videos:", error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "content-type": "application/json" } }
      );
    }

    // Get stats
    const { count: totalCount } = await supabase
      .from("youtube_org_videos")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId);

    const { count: activeCount } = await supabase
      .from("youtube_org_videos")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .eq("status", "active");

    return new Response(
      JSON.stringify({
        data: data || [],
        pagination: {
          offset,
          limit,
          total: totalCount || 0,
        },
        stats: {
          total: totalCount || 0,
          active: activeCount || 0,
          inactive: (totalCount || 0) - (activeCount || 0),
        },
      }),
      { headers: { ...corsHeaders, "content-type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in youtube-org-videos:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "content-type": "application/json" } }
    );
  }
});
