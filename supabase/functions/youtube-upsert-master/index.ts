import { supaAdmin, json } from "../_shared/supa.ts";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const adminToken = Deno.env.get("EDGE_ADMIN_TOKEN");
  const provided = req.headers.get("x-edge-admin-token") ?? "";
  if (!adminToken || provided !== adminToken) {
    return json({ error: "unauthorized" }, 401);
  }

  try {
    const body = await req.json();
    const {
      video_id, channel_id, title, description, url, thumbnail_url,
      published_at, duration_seconds, tags, metadata = {},
      transcript, transcript_language = "en", transcript_source = "auto", transcript_confidence = null
    } = body;

    if (!video_id || !channel_id) {
      return json({ error: "Missing required fields", required: ["video_id", "channel_id"] }, 400);
    }

    const { error: vmErr } = await supaAdmin
      .from("youtube_video_master")
      .upsert([{
        video_id,
        channel_id,
        title,
        description,
        url: url || `https://www.youtube.com/watch?v=${video_id}`,
        thumbnail_url,
        published_at,
        duration_seconds,
        tags,
        metadata
      }], { onConflict: "video_id" });
    if (vmErr) return json({ error: "Video upsert failed", details: vmErr.message }, 500);

    let transcriptSaved = false;
    if (transcript && String(transcript).trim()) {
      const { error: tmErr } = await supaAdmin
        .from("youtube_transcript_master")
        .upsert([{
          video_id,
          language: transcript_language,
          source: transcript_source,
          confidence: transcript_confidence,
          transcript: String(transcript).trim()
        }], { onConflict: "video_id,language" });
      if (tmErr) {
        return json({ warning: "Video saved but transcript failed", video_id, transcript_error: tmErr.message });
      }
      transcriptSaved = true;
    }

    return json({ success: true, video_id, transcript_saved: transcriptSaved, timestamp: new Date().toISOString() });
  } catch (e) {
    return json({ error: "Invalid request format", details: String(e) }, 400);
  }
});
