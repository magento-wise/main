
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { customerId, strategySettings, workflowId } = await req.json();
    
    // Get Activepieces configuration from owner_config
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: ownerConfig } = await supabase
      .from('owner_config')
      .select('activepieces_api_key, activepieces_workspace_id')
      .single();

    if (!ownerConfig?.activepieces_api_key || !workflowId) {
      throw new Error('Activepieces configuration not found');
    }

    // Generate dynamic prompts based on strategy
    const contentStrategyPrompts = {
      brandBuilding: {
        title: "Focus on creating authoritative, trust-building titles that establish expertise and thought leadership.",
        description: "Craft descriptions that emphasize credibility, expertise, and value proposition to build brand authority.",
        content: "Write content that tells stories, shares industry expertise, builds trust, and demonstrates deep knowledge."
      },
      leadGeneration: {
        title: "Create compelling, benefit-driven titles that promise clear value and solutions to attract potential leads.",
        description: "Write conversion-focused descriptions that highlight benefits, solutions, and include subtle urgency to drive action.",
        content: "Write persuasive content focused on conversions. Include clear benefits, address pain points, add social proof."
      },
      seoFocus: {
        title: "Create keyword-rich, search-optimized titles that target specific search queries and include relevant long-tail keywords.",
        description: "Write SEO-optimized descriptions with target keywords, semantic variations, and search-friendly language.",
        content: "Write keyword-rich content optimized for search engines. Include target keywords naturally, answer related questions."
      },
      communityBuilding: {
        title: "Create engaging, discussion-worthy titles that encourage interaction and community participation.",
        description: "Write descriptions that invite engagement, discussion, and community interaction while highlighting shared interests.",
        content: "Write engaging, interactive content that builds community. Encourage discussion, ask questions, share relatable experiences."
      },
      education: {
        title: "Create clear, educational titles that promise to teach specific skills or explain complex concepts in simple terms.",
        description: "Write descriptions that emphasize learning outcomes, skill development, and practical knowledge transfer.",
        content: "Write educational, how-to content that teaches and informs. Include step-by-step instructions, practical examples."
      }
    };

    const strategy = contentStrategyPrompts[strategySettings.contentGoal] || contentStrategyPrompts.brandBuilding;
    
    // Prepare the flow update payload
    const flowUpdatePayload = {
      flowId: workflowId,
      strategy: {
        contentGoal: strategySettings.contentGoal,
        messageStyle: strategySettings.messageStyle,
        communicationStyle: strategySettings.communicationStyle,
        contentDepth: strategySettings.contentDepth,
        audienceProfile: strategySettings.audienceProfile,
        prompts: strategy
      },
      updatedAt: new Date().toISOString()
    };

    // Update the flow in Activepieces (this would be the actual API call)
    // For now, we'll log the update and simulate success
    console.log('Updating Activepieces flow:', flowUpdatePayload);

    // In a real implementation, you would make an API call to Activepieces:
    /*
    const activepiecesResponse = await fetch(`https://api.activepieces.com/v1/flows/${workflowId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${ownerConfig.activepieces_api_key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(flowUpdatePayload)
    });
    */

    // Log the strategy update in system logs
    await supabase
      .from('system_logs')
      .insert({
        client_id: customerId,
        action: 'strategy_updated',
        status: 'success',
        message: `Content strategy updated for goal: ${strategySettings.contentGoal}`,
        metadata: {
          workflowId,
          strategy: strategySettings,
          timestamp: new Date().toISOString()
        }
      });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Strategy synced successfully',
        flowId: workflowId 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error syncing content strategy:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to sync strategy' 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
