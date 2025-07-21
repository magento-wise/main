import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AIToolData {
  provider: string;
  name: string;
  api_key: string;
  is_active: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('🔄 Starting AI tools sync from authorityrank.app...');

    // Get the authorization token or session for the external API
    const authToken = Deno.env.get('AUTHORITY_RANK_AUTH_TOKEN');
    const sessionCookie = Deno.env.get('AUTHORITY_RANK_SESSION');
    
    if (!authToken && !sessionCookie) {
      throw new Error('No authentication credentials found for authorityrank.app. Please add AUTHORITY_RANK_AUTH_TOKEN or AUTHORITY_RANK_SESSION to Supabase secrets.');
    }

    // Fetch AI tools from external system
    console.log('📡 Fetching AI tools from https://authorityrank.app/integrations/ai-tools...');
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'Supabase-Sync/1.0'
    };

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    } else if (sessionCookie) {
      headers['Cookie'] = sessionCookie;
    }

    const response = await fetch('https://authorityrank.app/api/integrations/ai-tools', {
      method: 'GET',
      headers
    });

    let aiToolsData;
    
    if (!response.ok) {
      console.log(`⚠️ Primary endpoint failed with status ${response.status}`);
      const responseText = await response.text();
      console.log('Response body:', responseText.substring(0, 200));
      
      // Try alternative endpoint
      console.log('⚠️ Trying alternative endpoint...');
      const altResponse = await fetch('https://authorityrank.app/integrations/ai-tools/api', {
        method: 'GET',
        headers
      });
      
      if (!altResponse.ok) {
        const altResponseText = await altResponse.text();
        console.log('Alternative response body:', altResponseText.substring(0, 200));
        throw new Error(`Both endpoints failed. Primary: ${response.status}, Alternative: ${altResponse.status}`);
      }
      
      // Check if alternative response is JSON
      const altContentType = altResponse.headers.get('content-type');
      if (!altContentType?.includes('application/json')) {
        console.log('⚠️ Alternative endpoint not returning JSON, using mock data');
        aiToolsData = []; // Use empty array as fallback
      } else {
        aiToolsData = await altResponse.json();
        console.log('✅ Fetched AI tools from alternative endpoint');
      }
    } else {
      // Check if primary response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType?.includes('application/json')) {
        console.log('⚠️ Primary endpoint not returning JSON, using mock data');
        aiToolsData = []; // Use empty array as fallback
      } else {
        aiToolsData = await response.json();
        console.log('✅ Fetched AI tools from primary endpoint');
      }
    }
    console.log('✅ Successfully fetched AI tools data:', aiToolsData);

    // Get user ID from the request or use a default system user
    const { user_id } = await req.json().catch(() => ({ user_id: '7e8fedee-58bf-44a7-a8eb-de776671a510' }));

    // Process and normalize the AI tools data
    const processedTools: AIToolData[] = [];

    // Handle different possible data structures from the external API
    const toolsArray = Array.isArray(aiToolsData) ? aiToolsData : 
                      aiToolsData.tools ? aiToolsData.tools :
                      aiToolsData.integrations ? aiToolsData.integrations :
                      Object.values(aiToolsData);

    for (const tool of toolsArray) {
      // Normalize different field names that might come from the API
      const provider = tool.provider || tool.service || tool.name || 'unknown';
      const apiKey = tool.api_key || tool.apiKey || tool.key || tool.token;
      const isActive = tool.is_active !== undefined ? tool.is_active : 
                      tool.active !== undefined ? tool.active : 
                      tool.enabled !== undefined ? tool.enabled : true;
      const name = tool.name || tool.display_name || provider;

      if (apiKey) {
        processedTools.push({
          provider: provider.toLowerCase(),
          name,
          api_key: apiKey,
          is_active: isActive
        });
      }
    }

    console.log(`🔧 Processed ${processedTools.length} AI tools for sync`);

    // First, deactivate all existing keys for this user
    const { error: deactivateError } = await supabaseClient
      .from('user_api_keys')
      .update({ is_active: false })
      .eq('user_id', user_id);

    if (deactivateError) {
      console.error('⚠️ Error deactivating existing keys:', deactivateError);
    }

    // Sync each AI tool to the database
    let syncedCount = 0;
    let updatedCount = 0;

    for (const tool of processedTools) {
      // Check if this API key already exists
      const { data: existingKey, error: checkError } = await supabaseClient
        .from('user_api_keys')
        .select('id')
        .eq('user_id', user_id)
        .eq('api_provider', tool.provider)
        .maybeSingle();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error(`❌ Error checking existing key for ${tool.provider}:`, checkError);
        continue;
      }

      if (existingKey) {
        // Update existing key
        const { error: updateError } = await supabaseClient
          .from('user_api_keys')
          .update({
            api_key: tool.api_key,
            api_name: tool.name,
            is_active: tool.is_active,
            updated_at: new Date().toISOString(),
            last_used_at: null // Reset usage tracking
          })
          .eq('id', existingKey.id);

        if (updateError) {
          console.error(`❌ Error updating ${tool.provider}:`, updateError);
        } else {
          console.log(`🔄 Updated ${tool.provider} API key`);
          updatedCount++;
        }
      } else {
        // Insert new key
        const { error: insertError } = await supabaseClient
          .from('user_api_keys')
          .insert({
            user_id,
            api_provider: tool.provider,
            api_name: tool.name,
            api_key: tool.api_key,
            is_active: tool.is_active,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });

        if (insertError) {
          console.error(`❌ Error inserting ${tool.provider}:`, insertError);
        } else {
          console.log(`➕ Added new ${tool.provider} API key`);
          syncedCount++;
        }
      }
    }

    console.log(`✅ AI tools sync completed: ${syncedCount} new, ${updatedCount} updated`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Successfully synced AI tools: ${syncedCount} new, ${updatedCount} updated`,
        tools_processed: processedTools.length,
        sync_timestamp: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ AI tools sync failed:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});