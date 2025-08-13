import { supaAdmin, json } from "../_shared/supa.ts";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "POST only" }, 405);
  }

  try {
    const body = await req.json();
    const { video_id, channel_id, title, description, transcript } = body;

    if (!video_id || !channel_id) {
      return json({ error: "Missing video_id or channel_id" }, 400);
    }

    // Upsert to youtube_video_master
    const { error: videoError } = await supaAdmin
      .from("youtube_video_master")
      .upsert({
        video_id,
        channel_id: channel_id.replace("org:", ""),
        title: title || "Unknown Title",
        description: description || "",
        url: `https://www.youtube.com/watch?v=${video_id}`,
        thumbnail_url: `https://img.youtube.com/vi/${video_id}/maxresdefault.jpg`,
        published_at: new Date().toISOString(),
        metadata: { source: "edge_function" },
      }, {
        onConflict: "video_id",
      });

    if (videoError) {
      console.error("Video upsert error:", videoError);
      return json({ error: videoError.message }, 500);
    }

    // Handle transcript if provided
    let transcriptSaved = false;
    if (transcript) {
      const { error: transcriptError } = await supaAdmin
        .from("youtube_transcript_master")
        .upsert({
          video_id,
          language: "en",
          transcript,
          confidence: 0.95,
          source: "manual",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "video_id,language",
        });

      if (transcriptError) {
        console.error("Transcript upsert error:", transcriptError);
      } else {
        transcriptSaved = true;
      }
    }

    return json({
      success: true,
      video_id,
      transcript_saved: transcriptSaved,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Error in youtube-upsert-master:", error);
    return json({ error: error.message }, 500);
  }
});
