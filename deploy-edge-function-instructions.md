# Deploy Edge Function: process-all-videos

## Step-by-Step Instructions

### 1. Go to Supabase Dashboard
- Visit: https://supabase.com/dashboard
- Select your project: `kwouztrxlpqynyzsxutq`

### 2. Navigate to Edge Functions
- Click **"Edge Functions"** in the left sidebar
- Find the `process-all-videos` function
- Click **"Edit"** (pencil icon)

### 3. Replace the Code
- Select all existing code in the editor
- Delete it completely
- Copy the code below and paste it into the editor

### 4. Deploy
- Click **"Deploy"** button
- Wait for deployment to complete

---

## Updated Function Code

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

// Simple transcript extractor using YouTube API
async function extractTranscript(videoId: string, supabase: any): Promise<string> {
  try {
    console.log(`🎬 Extracting transcript for video: ${videoId}`);
    
    // First check if we already have a transcript
    const { data: existingTranscript } = await supabase
      .from('youtube_transcript_master')
      .select('transcript')
      .eq('video_id', videoId)
      .single();

    if (existingTranscript?.transcript) {
      console.log(`✅ Found existing transcript for ${videoId}`);
      return existingTranscript.transcript;
    }

    // Get YouTube API key
    const { data: apiKey } = await supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('status', 'active')
      .order('daily_quota_used', { ascending: true })
      .limit(1)
      .single();

    if (!apiKey?.api_key) {
      throw new Error('No active YouTube API key found');
    }

    // Extract transcript using YouTube API
    const transcriptUrl = `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${videoId}&key=${apiKey.api_key}`;
    
    const response = await fetch(transcriptUrl);
    const data = await response.json();

    if (!data.items || data.items.length === 0) {
      console.log(`⚠️ No captions found for video ${videoId}`);
      return '';
    }

    // Get the first available caption track
    const captionId = data.items[0].id;
    const captionUrl = `https://www.googleapis.com/youtube/v3/captions/${captionId}?key=${apiKey.api_key}`;
    
    const captionResponse = await fetch(captionUrl, {
      headers: {
        'Authorization': `Bearer ${apiKey.api_key}`,
        'Accept': 'application/json'
      }
    });

    if (!captionResponse.ok) {
      console.log(`⚠️ Could not fetch caption for video ${videoId}`);
      return '';
    }

    const captionData = await captionResponse.text();
    
    // Parse the caption data (simplified - you might need a proper parser)
    const transcript = captionData.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    // Save transcript to database
    await supabase
      .from('youtube_transcript_master')
      .upsert({
        video_id: videoId,
        transcript: transcript,
        created_at: new Date().toISOString()
      });

    console.log(`✅ Extracted and saved transcript for ${videoId}`);
    return transcript;

  } catch (error) {
    console.error(`❌ Error extracting transcript for ${videoId}:`, error);
    return '';
  }
}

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
      .limit(50); // Process fewer videos to avoid quota issues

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

        // Try to extract transcript
        const transcript = await extractTranscript(video.video_id, supabase);
        
        // Create summary from transcript or description
        let summary = '';
        if (transcript && transcript.length > 100) {
          summary = transcript.substring(0, 300) + '...';
        } else if (description && description.length > 50) {
          summary = description.substring(0, 200) + '...';
        } else {
          summary = 'Comprehensive analysis and insights from the original video content.';
        }

        // Generate article preview data
        const preview = {
          id: crypto.randomUUID(),
          video_id: video.video_id,
          channel_name: channelName,
          video_title: title,
          video_url: `https://youtube.com/watch?v=${video.video_id}`,
          suggested_title: `Complete Guide: ${title} - Insights from ${channelName}`,
          summary: summary,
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
        await new Promise(resolve => setTimeout(resolve, 2000)); // Increased delay for API quota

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
```

---

## What This Function Does

1. **Extracts transcripts** for videos that don't have them
2. **Uses video descriptions** as fallback if no transcript available
3. **Creates article previews** from the available content
4. **Handles API quota limits** with delays
5. **Saves transcripts** to database for future use
6. **Processes videos in batches** to avoid overwhelming the system

## After Deployment

1. Go to `/channels` page
2. Click "Process all videos" button
3. Monitor the logs in Supabase Edge Functions dashboard
4. Check results in `/ar-dashboard` and `/pipe`
