export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-edge-admin-token, content-type",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
};

export const okCors = () => new Response("ok", { headers: corsHeaders });

export const jsonCors = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...corsHeaders },
  });
Ts
import { supabase } from '@/lib/supabase';

const { data: { session } } = await supabase.auth.getSession();
if (!session) {
  const { error } = await supabase.auth.signInWithOtp({ email: 'you@example.com' });
  // Or use your real sign-in flow (magic link, email+password, Google, etc.)
}
cat > supabase/functions/youtube-transcripts/index.ts <<'TS'
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, okCors, jsonCors } from "../_shared/cors.ts";

serve(async (req) => {
  // CORS preflight
  if (req.method === "OPTIONS") return okCors();

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return jsonCors({ error: "Authorization required" }, 401);

  const supa = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const url = new URL(req.url);
  const segments = url.pathname.split("/").filter(Boolean);

  if (req.method === "GET") {
    const orgId = url.searchParams.get("orgId");
    const videoId = url.searchParams.get("videoId");
    const lang = url.searchParams.get("lang") || "en";

    if (!orgId || !videoId)
      return jsonCors({ error: "orgId and videoId required" }, 400);

    // 1) Organization override takes priority
    const { data: override } = await supa
      .from("youtube_org_transcript_overrides")
      .select("transcript, language, source, confidence, created_at, updated_at")
      .eq("organization_id", orgId)
      .eq("video_id", videoId)
      .eq("language", lang)
      .maybeSingle();

    if (override) {
      return jsonCors({ ...override, scope: "override", editable: true });
    }

    // 2) Fallback to master transcript
    const { data: master, error } = await supa
      .from("youtube_transcript_master")
      .select("transcript, language, source, confidence, created_at, updated_at")
      .eq("video_id", videoId)
      .eq("language", lang)
      .single();

    if (error) return jsonCors({ error: "Transcript not found", video_id: videoId, language: lang }, 404);

    return jsonCors({ ...master, scope: "master", editable: true });
  }

  if (req.method === "PUT" && segments.includes("override")) {
    try {
      const { organization_id, video_id, language, transcript, confidence } = await req.json();
      if (!organization_id || !video_id || !language || !transcript)
        return jsonCors({ error: "organization_id, video_id, language, and transcript required" }, 400);

      const { data, error } = await supa
        .from("youtube_org_transcript_overrides")
        .upsert(
          [{
            organization_id,
            video_id,
            language,
            transcript: transcript.trim(),
            confidence,
            source: "user_override",
          }],
          { onConflict: "organization_id,video_id,language" }
        )
        .select()
        .single();

      if (error) return jsonCors({ error: error.message }, 500);
      return jsonCors({ ...data, scope: "override", message: "Transcript override saved successfully" });
    } catch (_e) {
      return jsonCors({ error: "Invalid request format" }, 400);
    }
  }

  return jsonCors({ error: "Method not allowed" }, 405);
});
