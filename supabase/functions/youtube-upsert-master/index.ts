import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getAdminClient } from "../_shared/supa.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "POST only" }), {
      status: 405,
      headers: { "content-type": "application/json", ...corsHeaders },
    });
  }

  try {
    const body = await req.json();
    const { video_id, channel_id, title, description, transcript } = body ?? {};

    if (!video_id || !channel_id) {
      return new Response(JSON.stringify({ error: "Missing video_id or channel_id" }), {
        status: 400,
        headers: { "content-type": "application/json", ...corsHeaders },
      });
    }

    const supaAdmin = getAdminClient();

    // upsert to youtube_video_master
    const { error: vmErr } = await supaAdmin
      .from("youtube_video_master")
      .upsert(
        { video_id, channel_id, title, description },
        { onConflict: "video_id" }
      );
    if (vmErr) {
      return new Response(JSON.stringify({ error: "video_master_upsert_failed", detail: vmErr.message }), {
        status: 500,
        headers: { "content-type": "application/json", ...corsHeaders },
      });
    }

    // optional transcript to youtube_transcript_master
    if (transcript) {
      const { error: tErr } = await supaAdmin
        .from("youtube_transcript_master")
        .upsert(
          {
            video_id,
            language: "en",
            transcript,
            source: "manual",
            confidence: 0.95,
          },
          { onConflict: "video_id,language" }
        );
      if (tErr) {
        return new Response(JSON.stringify({ error: "transcript_upsert_failed", detail: tErr.message }), {
          status: 500,
          headers: { "content-type": "application/json", ...corsHeaders },
        });
      }
    }

    const result = { success: true, video_id, timestamp: new Date().toISOString() };

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "content-type": "application/json", ...corsHeaders },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "parse_failed", detail: String(e) }), {
      status: 400,
      headers: { "content-type": "application/json", ...corsHeaders },
    });
  }
});
