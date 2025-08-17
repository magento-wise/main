import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: req.headers.get("Authorization")! } },
    });

    // auth
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    console.log('🔍 Process all videos started for user:', user.email);

    // Get customer data
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, strategy_settings')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      throw new Error('Customer not found');
    }

    // fetch pending videos from youtube_org_videos
    const { data: videos, error: listErr } = await supabase
      .from("youtube_org_videos")
      .select("id, video_id, metadata, organization_id")
      .eq("created_by_user_id", user.id)
      .eq("status", "pending")
      .limit(500); // safety cap

    if (listErr) throw listErr;

    if (!videos || videos.length === 0) {
      return new Response(JSON.stringify({ queued: 0, message: "No new videos to process." }), {
        headers: { ...corsHeaders, "content-type": "application/json" },
      });
    }

    console.log(`📹 Found ${videos.length} pending videos to process`);

    let processedCount = 0;
    const errors: string[] = [];

    // Process each video into article_previews
    for (const video of videos) {
      try {
        console.log(`🔍 Processing video: ${video.video_id}`);
        
        // Extract video metadata
        const title = video.metadata?.title || video.video_id || 'Untitled Video';
        const description = video.metadata?.description || '';
        const channelName = video.metadata?.channelTitle || 'Unknown Channel';

        // Generate article preview data
        const preview = {
          id: crypto.randomUUID(),
          video_id: video.video_id,
          channel_name: channelName,
          video_title: title,
          video_url: `https://youtube.com/watch?v=${video.video_id}`,
          suggested_title: `Complete Guide: ${title} - Insights from ${channelName}`,
          summary: description.length > 200 ? description.substring(0, 200) + '...' : description || 'Comprehensive analysis and insights from the original video content.',
          strategic_fit: 'Content Creation',
          strategic_value: 'High - Popular content with good engagement',
          status: 'pending',
          user_id: user.id,
          created_at: new Date().toISOString()
        };

        // Insert into article_previews
        const { error: insertError } = await supabase
          .from('article_previews')
          .insert(preview);

        if (insertError) {
          throw new Error(`Failed to insert preview: ${insertError.message}`);
        }

        // Update video status to completed
        const { error: updateError } = await supabase
          .from('youtube_org_videos')
          .update({
            status: 'completed',
            last_processed_at: new Date().toISOString(),
            last_error_message: null
          })
          .eq('id', video.id);

        if (updateError) {
          console.error(`⚠️ Error updating video status: ${updateError.message}`);
        }

        console.log(`✅ Successfully processed video: ${video.video_id}`);
        processedCount++;

        // Small delay to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        console.error(`❌ Error processing video ${video.video_id}:`, error);
        errors.push(`Video ${video.video_id}: ${error.message}`);
        
        // Update video with error status
        await supabase
          .from('youtube_org_videos')
          .update({
            status: 'error',
            last_error_message: error.message,
            last_processed_at: new Date().toISOString()
          })
          .eq('id', video.id);
      }
    }

    console.log(`🎉 Process all videos completed. Processed ${processedCount} videos`);

    return new Response(JSON.stringify({ 
      queued: processedCount,
      errors: errors.length > 0 ? errors : undefined,
      message: `Successfully processed ${processedCount} videos${errors.length > 0 ? ` (${errors.length} errors)` : ''}`
    }), {
      headers: { ...corsHeaders, "content-type": "application/json" },
    });

  } catch (e) {
    console.error('❌ Process all videos error:', e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, "content-type": "application/json" },
    });
  }
});
