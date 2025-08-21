import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { supaAdmin } from "../_shared/supa.ts";
import { corsFor, preflight } from "../_shared/cors.ts";

const json = (body: unknown, status = 200, cors: Record<string, string>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...cors },
  });

const toInt = (v: string | null, d: number) => {
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : d;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return preflight(req);
  const cors = corsFor(req);
  
  if (req.method !== "GET") return json({ error: "GET only" }, 405, cors);

  try {
    const url = new URL(req.url);
    const orgId = url.searchParams.get("orgId");
    const status = url.searchParams.get("status") ?? undefined;
    const limit = toInt(url.searchParams.get("limit"), 50);
    const offset = toInt(url.searchParams.get("offset"), 0);
    if (!orgId) return json({ error: "Missing orgId" }, 400, cors);

    let query = supaAdmin
      .from("youtube_org_videos")
      .select('id,organization_id,video_id,status,created_at,updated_at,youtube_video_master(title,video_id,channel_id,description,published_at,thumbnail_url,duration_seconds,tags)')
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false });

    if (status) query = query.eq("status", status);

    const { data, error } = await query.range(offset, Math.max(offset, offset + limit - 1));
    if (error) return json({ error: "list_failed", detail: error.message }, 500, cors);

    const [pending, processed] = await Promise.all([
      supaAdmin.from("youtube_org_videos").select("*", { count: "exact", head: true }).eq("organization_id", orgId).eq("status", "pending"),
      supaAdmin.from("youtube_org_videos").select("*", { count: "exact", head: true }).eq("organization_id", orgId).eq("status", "processed"),
    ]);

    return json({
      data: data ?? [],
      pagination: { offset, limit },
      stats: { pending: pending.count ?? 0, processed: processed.count ?? 0 },
    }, 200, cors);
  } catch (e) {
    return json({ error: "unhandled", detail: String(e) }, 500, cors);
  }
});
