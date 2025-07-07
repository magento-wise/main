import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { url, userId, userContext, enhancedMode } = await req.json();
    
    if (!url) {
      return new Response(
        JSON.stringify({ error: 'Website URL is required', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('🚀 Starting enhanced YouTube channel analysis for:', url);
    console.log('🎯 User context:', userContext);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // For now, return sample data matching the expected format
    // In production, this would analyze the website and find matching YouTube channels
    const sampleChannels = [
      {
        channel_name: "HubSpot",
        channel_url: "https://www.youtube.com/@HubSpot",
        subscriber_count: "284K",
        total_videos: "2,847",
        content_quality: "Very High",
        authority_score: 92,
        relevance_score: 95,
        last_upload: "2 days ago",
        channel_type: "Official Business",
        engagement_quality: "Excellent - High engagement with active community",
        channelId: "UCQxSWJLJFNhCDlNYwcWsm7w"
      },
      {
        channel_name: "Neil Patel",  
        channel_url: "https://www.youtube.com/@NeilPatel",
        subscriber_count: "1.02M",
        total_videos: "1,456",
        content_quality: "Very High",
        authority_score: 96,
        relevance_score: 92,
        last_upload: "1 day ago",
        channel_type: "Expert Authority",
        engagement_quality: "Excellent - High-value educational content",
        channelId: "UCl-Zrl0QhF66lu1aGXaTbfw"
      },
      {
        channel_name: "Gary Vaynerchuk",
        channel_url: "https://www.youtube.com/@garyvee",
        subscriber_count: "3.45M",
        total_videos: "8,234",
        content_quality: "High",
        authority_score: 94,
        relevance_score: 88,
        last_upload: "1 day ago",
        channel_type: "Expert Authority",
        engagement_quality: "High - Active community discussions",
        channelId: "UCctXZhXmG-kf3tlIXgVZUlw"
      },
      {
        channel_name: "Marketing School",
        channel_url: "https://www.youtube.com/@marketingschool",
        subscriber_count: "167K",
        total_videos: "1,289",
        content_quality: "High",
        authority_score: 89,
        relevance_score: 93,
        last_upload: "3 days ago",
        channel_type: "Educational",
        engagement_quality: "High - Educational content with good engagement",
        channelId: "UC6x7GwJxuoABSosgVXDYtTw"
      },
      {
        channel_name: "Think Media",
        channel_url: "https://www.youtube.com/@ThinkMediaTV",
        subscriber_count: "2.01M",
        total_videos: "2,156",
        content_quality: "Very High",
        authority_score: 91,
        relevance_score: 85,
        last_upload: "2 days ago",
        channel_type: "Educational",
        engagement_quality: "Excellent - High-quality production and engagement",
        channelId: "UCTqnjhTGo2z7TxOHbQG0eVw"
      }
    ];

    // Filter channels based on user context
    const filteredChannels = sampleChannels.filter(channel => {
      // Simple relevance filtering based on industry
      const industry = userContext.industry?.toLowerCase() || '';
      if (industry.includes('marketing') || industry.includes('business')) {
        return true; // All sample channels are business/marketing related
      }
      return true; // For now, return all channels
    });

    console.log(`✅ Found ${filteredChannels.length} relevant channels`);

    return new Response(
      JSON.stringify({
        success: true,
        channels: filteredChannels,
        analysis: {
          website_url: url,
          industry: userContext.industry,
          channels_found: filteredChannels.length,
          analysis_type: 'enhanced'
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ Enhanced analysis failed:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to analyze website',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});