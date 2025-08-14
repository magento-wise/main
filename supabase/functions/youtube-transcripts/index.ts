import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsFor, preflight } from "../_shared/cors.ts";
import { supaAdmin, json } from "../_shared/supa.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const edgeAdminToken = Deno.env.get("EDGE_ADMIN_TOKEN")!;
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

// Create regular client for non-admin requests
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

serve(async (req) => {
  if (req.method === "OPTIONS") return preflight(req);
  const cors = corsFor(req);

  try {
    const url = new URL(req.url);
    const path = url.pathname.split("/").pop();

    // Check for admin token in headers
    const adminToken = req.headers.get("x-edge-admin-token");
    const isAdmin = adminToken === edgeAdminToken;

    // Use appropriate client based on admin status
    const client = isAdmin ? supaAdmin : supabase;

    if (req.method === "GET") {
      // GET /youtube-transcripts - Get transcript
      const orgId = url.searchParams.get("orgId");
      const videoId = url.searchParams.get("videoId");
      const lang = url.searchParams.get("lang") || "en";

      if (!orgId || !videoId) {
        return new Response(
          JSON.stringify({ error: "Missing orgId or videoId" }),
          { status: 400, headers: { "content-type": "application/json", ...cors } }
        );
      }

      // First check for user override
      const { data: override, error: overrideError } = await client
        .from("youtube_org_transcript_overrides")
        .select("*")
        .eq("organization_id", orgId)
        .eq("video_id", videoId)
        .eq("language", lang)
        .single();

      if (override) {
        const result = {
          transcript: override.transcript,
          language: override.language,
          source: "user_override",
          confidence: override.confidence,
          created_at: override.created_at,
          updated_at: override.updated_at,
          scope: "override",
          editable: true,
        };

        return new Response(JSON.stringify(result), {
          status: 200,
          headers: { "content-type": "application/json", ...cors },
        });
      }

      // Fall back to master transcript
      const { data: master, error: masterError } = await client
        .from("youtube_transcript_master")
        .select("*")
        .eq("video_id", videoId)
        .eq("language", lang)
        .single();

      if (masterError && masterError.code !== "PGRST116") {
        throw masterError;
      }

      if (master) {
        const result = {
          transcript: master.transcript,
          language: master.language,
          source: "master",
          confidence: master.confidence,
          created_at: master.created_at,
          updated_at: master.updated_at,
          scope: "master",
          editable: true,
        };

        return new Response(JSON.stringify(result), {
          status: 200,
          headers: { "content-type": "application/json", ...cors },
        });
      }

      return new Response(
        JSON.stringify({ error: "Transcript not found" }),
        { status: 404, headers: { "content-type": "application/json", ...cors } }
      );
    }

    if (req.method === "PUT" && path === "override") {
      // PUT /youtube-transcripts/override - Save transcript override
      const body = await req.json();
      const { organization_id, video_id, language, transcript, confidence } = body;

      console.log(JSON.stringify({ fn: "youtube-transcripts", route: "PUT /override", orgId: organization_id, video_id, ts: new Date().toISOString() }));

      if (!organization_id || !video_id || !language || !transcript) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          { status: 400, headers: { "content-type": "application/json", ...cors } }
        );
      }

      // Upsert the override
      const { data, error } = await client
        .from("youtube_org_transcript_overrides")
        .upsert({
          organization_id,
          video_id,
          language,
          transcript,
          confidence: confidence || 0.95,
          source: "user_override",
          scope: "override",
        }, {
          onConflict: "organization_id,video_id,language",
        })
        .select()
        .single();

      if (error) {
        console.error("Error saving override:", error);
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { "content-type": "application/json", ...cors } }
        );
      }

      const result = {
        ...data,
        message: "Override saved",
      };

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { "content-type": "application/json", ...cors },
      });
    }

    if (req.method === "DELETE" && path === "override") {
      // DELETE /youtube-transcripts/override - Remove transcript override
      const body = await req.json();
      const { organization_id, video_id, language } = body;

      console.log(JSON.stringify({ fn: "youtube-transcripts", route: "DELETE /override", orgId: organization_id, video_id, ts: new Date().toISOString() }));

      if (!organization_id || !video_id) {
        return new Response(
          JSON.stringify({ error: "Missing organization_id or video_id" }),
          { status: 400, headers: { "content-type": "application/json", ...cors } }
        );
      }

      // Check admin token
      const adminToken = req.headers.get("x-edge-admin-token");
      if (!adminToken || adminToken !== edgeAdminToken) {
        return new Response(
          JSON.stringify({ error: "Unauthorized - admin token required" }),
          { status: 401, headers: { "content-type": "application/json", ...cors } }
        );
      }

      // Delete the override
      const { error } = await supaAdmin
        .from("youtube_org_transcript_overrides")
        .delete()
        .match({ organization_id, video_id, language: language || "en" });

      if (error) {
        console.error("Error deleting override:", error);
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { "content-type": "application/json", ...cors } }
        );
      }

      return new Response(JSON.stringify({ 
        success: true, 
        message: "Override deleted",
        removed: { organization_id, video_id, language: language || "en" }
      }), {
        status: 200,
        headers: { "content-type": "application/json", ...cors },
      });
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { "content-type": "application/json", ...cors } }
    );

  } catch (error) {
    console.error("Error in youtube-transcripts:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "content-type": "application/json", ...cors } }
    );
  }
});
