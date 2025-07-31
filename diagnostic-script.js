// Comprehensive Diagnostic Script for YouTube-to-Article Workflow Issues
// Run this in your browser console or as a Node.js script

console.log('🔍 Starting comprehensive workflow diagnostics...');

// 1. Check API Key Availability
async function checkApiKeys() {
    console.log('\n📋 1. CHECKING API KEY AVAILABILITY');

    try {
        // Check Platform API Keys (where /integrations/ai-tools stores them)
        const { data: platformKeys, error: platformError } = await supabase
            .from('platform_api_keys')
            .select('id, provider, status, daily_quota_used, daily_quota_limit, user_id, api_key')
            .eq('status', 'active');

        console.log('�  Platform API Keys (Main Storage):', {
            count: platformKeys?.length || 0,
            keys: platformKeys?.map(k => ({
                id: k.id.substring(0, 8),
                provider: k.provider,
                user_id: k.user_id?.substring(0, 8),
                quota: `${k.daily_quota_used || 0}/${k.daily_quota_limit || 0}`,
                keyPreview: k.api_key?.substring(0, 10) + '...'
            })) || [],
            error: platformError
        });

        // Group by provider
        const keysByProvider = {};
        platformKeys?.forEach(key => {
            if (!keysByProvider[key.provider]) {
                keysByProvider[key.provider] = [];
            }
            keysByProvider[key.provider].push(key);
        });

        console.log('📊 Keys by Provider:', keysByProvider);

        // Check specific providers needed for workflow
        const openaiKeys = platformKeys?.filter(k => k.provider === 'openai') || [];
        const claudeKeys = platformKeys?.filter(k => k.provider === 'anthropic') || [];
        const youtubeKeys = platformKeys?.filter(k => k.provider === 'youtube') || [];

        console.log('🤖 OpenAI Keys:', {
            count: openaiKeys.length,
            active: openaiKeys.filter(k => k.status === 'active').length
        });

        console.log('🧠 Claude/Anthropic Keys:', {
            count: claudeKeys.length,
            active: claudeKeys.filter(k => k.status === 'active').length
        });

        console.log('📺 YouTube Keys:', {
            count: youtubeKeys.length,
            active: youtubeKeys.filter(k => k.status === 'active').length
        });

        // Check legacy tables for comparison
        const { data: legacyOpenai } = await supabase
            .from('openai_api_keys')
            .select('id, status')
            .eq('status', 'active');

        const { data: legacyYoutube } = await supabase
            .from('youtube_api_keys')
            .select('id, status')
            .eq('status', 'active');

        console.log('📚 Legacy Tables (for comparison):', {
            openai_api_keys: legacyOpenai?.length || 0,
            youtube_api_keys: legacyYoutube?.length || 0
        });

    } catch (error) {
        console.error('❌ Error checking API keys:', error);
    }
}

// 2. Check Claude Configuration
async function checkClaudeConfig() {
    console.log('\n📋 2. CHECKING CLAUDE AI CONFIGURATION');

    try {
        // Check platform_api_keys for Claude keys (primary location)
        const { data: claudeKeys, error: claudeError } = await supabase
            .from('platform_api_keys')
            .select('id, api_key, status, user_id, created_at')
            .eq('provider', 'anthropic')
            .eq('status', 'active');

        console.log('🎨 Claude Keys in platform_api_keys:', {
            count: claudeKeys?.length || 0,
            keys: claudeKeys?.map(k => ({
                id: k.id.substring(0, 8),
                user_id: k.user_id?.substring(0, 8),
                keyPreview: k.api_key?.substring(0, 15) + '...',
                created: new Date(k.created_at).toLocaleDateString()
            })) || [],
            error: claudeError
        });

        // Check owner config for Claude settings (fallback location)
        const { data: ownerConfigs, error: configError } = await supabase
            .from('owner_config')
            .select('claude_api_key, global_settings')
            .order('created_at', { ascending: false })
            .limit(1);

        const config = ownerConfigs?.[0];

        console.log('🏢 Owner Config Claude Settings:', {
            hasClaudeApiKey: !!config?.claude_api_key,
            claudeKeyLength: config?.claude_api_key?.length || 0,
            hasGlobalSettings: !!config?.global_settings,
            hasClaudePrompt: !!(config?.global_settings)?.claude_enhancement_prompt,
            error: configError
        });

        // Check if Claude enhancement prompt exists
        if (config?.global_settings) {
            const globalSettings = config.global_settings;
            console.log('📝 Claude Enhancement Prompt:', {
                exists: !!globalSettings.claude_enhancement_prompt,
                length: globalSettings.claude_enhancement_prompt?.length || 0,
                preview: globalSettings.claude_enhancement_prompt?.substring(0, 100) || 'Not found'
            });
        }

        // Summary
        const totalClaudeKeys = (claudeKeys?.length || 0) + (config?.claude_api_key ? 1 : 0);
        console.log('📊 Claude Configuration Summary:', {
            totalClaudeKeysAvailable: totalClaudeKeys,
            primarySource: claudeKeys?.length > 0 ? 'platform_api_keys' : 'owner_config',
            recommendedAction: totalClaudeKeys === 0 ? 'Add Claude API key via /integrations/ai-tools' : 'Configuration looks good'
        });

    } catch (error) {
        console.error('❌ Error checking Claude config:', error);
    }
}

// 3. Test YouTube Monitor Function
async function testYouTubeMonitor() {
    console.log('\n📋 3. TESTING YOUTUBE MONITOR FUNCTION');

    try {
        // Get a test channel
        const { data: channels } = await supabase
            .from('youtube_channels')
            .select('channel_id, customer_id, customers!inner(user_id)')
            .eq('is_active', true)
            .limit(1);

        if (!channels || channels.length === 0) {
            console.log('⚠️ No active channels found for testing');
            return;
        }

        const testChannel = channels[0];
        console.log('🧪 Testing with channel:', testChannel.channel_id);

        // Test the YouTube monitor function
        const { data, error } = await supabase.functions.invoke('youtube-monitor', {
            body: {
                channelId: testChannel.channel_id,
                customerId: testChannel.customer_id,
                userId: testChannel.customers.user_id,
                test: true // Test mode
            }
        });

        console.log('📺 YouTube Monitor Test Result:', {
            success: !error,
            data: data,
            error: error
        });

    } catch (error) {
        console.error('❌ Error testing YouTube monitor:', error);
    }
}

// 4. Test Article Generation
async function testArticleGeneration() {
    console.log('\n📋 4. TESTING ARTICLE GENERATION');

    try {
        // Get a test article preview
        const { data: previews } = await supabase
            .from('article_previews')
            .select('*')
            .eq('status', 'approved')
            .limit(1);

        if (!previews || previews.length === 0) {
            console.log('⚠️ No approved previews found for testing');
            return;
        }

        const testPreview = previews[0];
        console.log('🧪 Testing with preview:', testPreview.suggested_title);

        // Test the unified article generation function
        const { data, error } = await supabase.functions.invoke('unified-article-generation', {
            body: {
                preview_ids: [testPreview.id],
                user_id: testPreview.user_id,
                customer_id: testPreview.customer_id
            }
        });

        console.log('📝 Article Generation Test Result:', {
            success: !error,
            data: data,
            error: error
        });

    } catch (error) {
        console.error('❌ Error testing article generation:', error);
    }
}

// 5. Check Recent Workflow Activity
async function checkRecentActivity() {
    console.log('\n📋 5. CHECKING RECENT WORKFLOW ACTIVITY');

    try {
        // Check recent article previews
        const { data: recentPreviews, error: previewError } = await supabase
            .from('article_previews')
            .select('id, status, created_at, suggested_title')
            .order('created_at', { ascending: false })
            .limit(5);

        console.log('📋 Recent Article Previews:', {
            count: recentPreviews?.length || 0,
            previews: recentPreviews?.map(p => ({
                id: p.id.substring(0, 8),
                status: p.status,
                title: p.suggested_title?.substring(0, 50),
                created: new Date(p.created_at).toLocaleString()
            })) || [],
            ...(previewError && { error: previewError })
        });

        // Check recent articles
        const { data: recentArticles, error: articleError } = await supabase
            .from('articles')
            .select('id, status, workflow_stage, enhanced_by, created_at, title')
            .order('created_at', { ascending: false })
            .limit(5);

        console.log('📰 Recent Articles:', {
            count: recentArticles?.length || 0,
            articles: recentArticles?.map(a => ({
                id: a.id.substring(0, 8),
                status: a.status,
                stage: a.workflow_stage,
                enhanced: a.enhanced_by,
                title: a.title?.substring(0, 50),
                created: new Date(a.created_at).toLocaleString()
            })) || [],
            error: articleError
        });

    } catch (error) {
        console.error('❌ Error checking recent activity:', error);
    }
}

// 6. Check Cron Jobs Status
async function checkCronJobs() {
    console.log('\n📋 6. CHECKING CRON JOBS STATUS');

    try {
        const { data, error } = await supabase.rpc('get_active_cron_jobs');

        console.log('⏰ Active Cron Jobs:', {
            count: data?.length || 0,
            jobs: data?.map(job => ({
                name: job.jobname,
                schedule: job.schedule,
                active: job.active
            })) || [],
            error: error
        });

    } catch (error) {
        console.error('❌ Error checking cron jobs:', error);
    }
}

// Run all diagnostics
async function runFullDiagnostic() {
    console.log('🚀 STARTING FULL WORKFLOW DIAGNOSTIC');
    console.log('=====================================');

    await checkApiKeys();
    await checkClaudeConfig();
    await testYouTubeMonitor();
    await testArticleGeneration();
    await checkRecentActivity();
    await checkCronJobs();

    console.log('\n✅ DIAGNOSTIC COMPLETE');
    console.log('=====================================');
    console.log('📊 Review the results above to identify issues');
    console.log('💡 Common fixes:');
    console.log('   - Add missing API keys');
    console.log('   - Check quota limits');
    console.log('   - Verify Claude API key in environment');
    console.log('   - Ensure cron jobs are active');
}

// Helper function to add Claude enhancement prompt
async function addClaudeEnhancementPrompt(prompt) {
    console.log('\n📝 ADDING CLAUDE ENHANCEMENT PROMPT');
    
    try {
        // Get current owner config
        const { data: currentConfig } = await supabase
            .from('owner_config')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(1);

        const config = currentConfig?.[0] || {};
        const globalSettings = config.global_settings || {};
        
        // Add the enhancement prompt
        globalSettings.claude_enhancement_prompt = prompt;
        
        // Update or insert the config
        const { data, error } = await supabase
            .from('owner_config')
            .upsert({
                ...config,
                global_settings: globalSettings,
                updated_at: new Date().toISOString()
            });

        console.log('✅ Claude Enhancement Prompt Added:', {
            success: !error,
            promptLength: prompt.length,
            error: error
        });

        return { success: !error, error };
    } catch (error) {
        console.error('❌ Error adding Claude prompt:', error);
        return { success: false, error };
    }
}

// Export for use
if (typeof window !== 'undefined') {
    // Browser environment
    window.runWorkflowDiagnostic = runFullDiagnostic;
    window.addClaudeEnhancementPrompt = addClaudeEnhancementPrompt;
    console.log('💡 Available functions:');
    console.log('   - runWorkflowDiagnostic() - Run full diagnostic');
    console.log('   - addClaudeEnhancementPrompt("your prompt here") - Add Claude prompt');
} else {
    // Node.js environment
    module.exports = { runFullDiagnostic, addClaudeEnhancementPrompt };
}