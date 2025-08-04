-- 🔧 PIPELINE SCHEMA FIX SCRIPT
-- Run this in your Supabase SQL editor to align your database with the documented pipeline

-- ============================================================================
-- PHASE 1: CREATE MISSING TABLES
-- ============================================================================

-- 1.1: Create youtube_videos table (Stage 1-2: Video Discovery)
CREATE TABLE IF NOT EXISTS youtube_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id TEXT NOT NULL UNIQUE,
    channel_id UUID REFERENCES youtube_channels(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    duration_seconds INTEGER,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    published_at TIMESTAMP WITH TIME ZONE,
    discovered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processing_status TEXT DEFAULT 'discovered' CHECK (processing_status IN ('discovered', 'analyzed', 'preview_generated', 'skipped', 'error')),
    skip_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for youtube_videos
CREATE INDEX IF NOT EXISTS idx_youtube_videos_channel_id ON youtube_videos(channel_id);
CREATE INDEX IF NOT EXISTS idx_youtube_videos_processing_status ON youtube_videos(processing_status);
CREATE INDEX IF NOT EXISTS idx_youtube_videos_discovered_at ON youtube_videos(discovered_at);
CREATE INDEX IF NOT EXISTS idx_youtube_videos_view_count ON youtube_videos(view_count);

-- Enable RLS for youtube_videos
ALTER TABLE youtube_videos ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for youtube_videos
CREATE POLICY "Users can view videos from their channels" ON youtube_videos
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM youtube_channels 
            WHERE youtube_channels.id = youtube_videos.channel_id 
            AND youtube_channels.user_id = auth.uid()
        )
    );

CREATE POLICY "System can manage all videos" ON youtube_videos
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- 1.2: Create scan_log table (Stage 1-2: Monitoring Log)
CREATE TABLE IF NOT EXISTS scan_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID REFERENCES youtube_channels(id) ON DELETE CASCADE,
    scan_type TEXT NOT NULL CHECK (scan_type IN ('scheduled', 'manual', 'priority')),
    videos_found INTEGER DEFAULT 0,
    videos_processed INTEGER DEFAULT 0,
    previews_generated INTEGER DEFAULT 0,
    scan_status TEXT DEFAULT 'running' CHECK (scan_status IN ('running', 'completed', 'failed', 'cancelled')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    scan_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for scan_log
CREATE INDEX IF NOT EXISTS idx_scan_log_channel_id ON scan_log(channel_id);
CREATE INDEX IF NOT EXISTS idx_scan_log_scan_status ON scan_log(scan_status);
CREATE INDEX IF NOT EXISTS idx_scan_log_started_at ON scan_log(started_at);

-- Enable RLS for scan_log
ALTER TABLE scan_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for scan_log
CREATE POLICY "Users can view scan logs for their channels" ON scan_log
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM youtube_channels 
            WHERE youtube_channels.id = scan_log.channel_id 
            AND youtube_channels.user_id = auth.uid()
        )
    );

CREATE POLICY "System can manage all scan logs" ON scan_log
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- 1.3: Create user_prompt_overrides table
CREATE TABLE IF NOT EXISTS user_prompt_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    prompt_type TEXT NOT NULL CHECK (prompt_type IN ('article_generation', 'seo_enhancement', 'banner_generation', 'preview_generation')),
    custom_prompt TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, prompt_type)
);

-- Enable RLS for user_prompt_overrides
ALTER TABLE user_prompt_overrides ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_prompt_overrides
CREATE POLICY "Users can manage their own prompt overrides" ON user_prompt_overrides
    FOR ALL USING (auth.uid() = user_id);

-- 1.4: Create platform_default_prompts table
CREATE TABLE IF NOT EXISTS platform_default_prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_type TEXT NOT NULL CHECK (prompt_type IN ('article_generation', 'seo_enhancement', 'banner_generation', 'preview_generation')),
    prompt_name TEXT NOT NULL,
    prompt_content TEXT NOT NULL,
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(prompt_type, prompt_name, version)
);

-- Enable RLS for platform_default_prompts
ALTER TABLE platform_default_prompts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for platform_default_prompts
CREATE POLICY "Anyone can view active default prompts" ON platform_default_prompts
    FOR SELECT USING (is_active = true);

CREATE POLICY "System can manage default prompts" ON platform_default_prompts
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- 1.5: Create user_banner_settings table
CREATE TABLE IF NOT EXISTS user_banner_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    default_style TEXT DEFAULT 'modern',
    default_colors JSONB DEFAULT '{"primary": "#3B82F6", "secondary": "#1F2937", "accent": "#F59E0B"}',
    default_fonts JSONB DEFAULT '{"heading": "Inter", "body": "Inter"}',
    auto_generate BOOLEAN DEFAULT true,
    require_approval BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Enable RLS for user_banner_settings
ALTER TABLE user_banner_settings ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_banner_settings
CREATE POLICY "Users can manage their own banner settings" ON user_banner_settings
    FOR ALL USING (auth.uid() = user_id);

-- 1.6: Create banner_generation_prompts table
CREATE TABLE IF NOT EXISTS banner_generation_prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    prompt_name TEXT NOT NULL,
    prompt_content TEXT NOT NULL,
    style_settings JSONB DEFAULT '{}',
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for banner_generation_prompts
ALTER TABLE banner_generation_prompts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for banner_generation_prompts
CREATE POLICY "Users can manage their own banner prompts" ON banner_generation_prompts
    FOR ALL USING (auth.uid() = user_id);

-- ============================================================================
-- PHASE 2: ADD MISSING COLUMNS TO EXISTING TABLES
-- ============================================================================

-- 2.1: Add missing columns to youtube_channels
DO $$ 
BEGIN
    -- Add last_scanned_at if it doesn't exist (renamed from last_checked_at)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'last_scanned_at') THEN
        ALTER TABLE youtube_channels ADD COLUMN last_scanned_at TIMESTAMP WITH TIME ZONE;
        -- Copy data from last_checked_at if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'last_checked_at') THEN
            UPDATE youtube_channels SET last_scanned_at = last_checked_at WHERE last_checked_at IS NOT NULL;
        END IF;
    END IF;
    
    -- Add scan_priority if it doesn't exist (renamed from processing_priority)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'scan_priority') THEN
        ALTER TABLE youtube_channels ADD COLUMN scan_priority INTEGER DEFAULT 3;
        -- Copy data from processing_priority if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'processing_priority') THEN
            UPDATE youtube_channels SET scan_priority = processing_priority WHERE processing_priority IS NOT NULL;
        END IF;
    END IF;
    
    -- Add avatar_url if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'avatar_url') THEN
        ALTER TABLE youtube_channels ADD COLUMN avatar_url TEXT;
    END IF;
    
    -- Add video_count if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'video_count') THEN
        ALTER TABLE youtube_channels ADD COLUMN video_count INTEGER DEFAULT 0;
    END IF;
    
    -- Add view_count if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_channels' AND column_name = 'view_count') THEN
        ALTER TABLE youtube_channels ADD COLUMN view_count INTEGER DEFAULT 0;
    END IF;
END $$;

-- 2.2: Add missing columns to article_previews
DO $$ 
BEGIN
    -- Add generation_article_id if it doesn't exist (for linking to generated articles)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_previews' AND column_name = 'generation_article_id') THEN
        ALTER TABLE article_previews ADD COLUMN generation_article_id UUID REFERENCES articles(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_article_previews_generation_article_id ON article_previews(generation_article_id);
    END IF;
END $$;

-- 2.3: Add missing columns to articles
DO $$ 
BEGIN
    -- Add full_article_generated_at if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'full_article_generated_at') THEN
        ALTER TABLE articles ADD COLUMN full_article_generated_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Add seo_enhanced_at if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'seo_enhanced_at') THEN
        ALTER TABLE articles ADD COLUMN seo_enhanced_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Add seo_enhanced_by if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'seo_enhanced_by') THEN
        ALTER TABLE articles ADD COLUMN seo_enhanced_by TEXT;
    END IF;
    
    -- Add preview_id if it doesn't exist (should already exist from migration)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'preview_id') THEN
        ALTER TABLE articles ADD COLUMN preview_id UUID REFERENCES article_previews(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_articles_preview_id ON articles(preview_id);
    END IF;
END $$;

-- 2.4: Add missing columns to article_banners
DO $$ 
BEGIN
    -- Add approval_status if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_banners' AND column_name = 'approval_status') THEN
        ALTER TABLE article_banners ADD COLUMN approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected', 'auto_approved'));
    END IF;
    
    -- Add approved_at if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_banners' AND column_name = 'approved_at') THEN
        ALTER TABLE article_banners ADD COLUMN approved_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Add approved_by if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_banners' AND column_name = 'approved_by') THEN
        ALTER TABLE article_banners ADD COLUMN approved_by UUID REFERENCES auth.users(id);
    END IF;
END $$;

-- ============================================================================
-- PHASE 3: STANDARDIZE STATUS VALUES
-- ============================================================================

-- 3.1: Update article_previews status constraint
ALTER TABLE article_previews DROP CONSTRAINT IF EXISTS article_previews_status_check;
ALTER TABLE article_previews ADD CONSTRAINT article_previews_status_check 
    CHECK (status IN ('pending', 'approved', 'rejected', 'processing', 'completed', 'failed'));

-- 3.2: Update articles status constraint
ALTER TABLE articles DROP CONSTRAINT IF EXISTS articles_status_check;
ALTER TABLE articles ADD CONSTRAINT articles_status_check 
    CHECK (status IN ('queued', 'generating', 'awaiting_final_approval', 'published', 'rejected'));

-- 3.3: Update articles workflow_stage constraint
ALTER TABLE articles DROP CONSTRAINT IF EXISTS articles_workflow_stage_check;
ALTER TABLE articles ADD CONSTRAINT articles_workflow_stage_check 
    CHECK (workflow_stage IN ('queued_for_generation', 'generating', 'awaiting_enhancement', 'awaiting_banner', 'awaiting_final_approval', 'published', 'rejected'));

-- ============================================================================
-- PHASE 4: CREATE UPDATED_AT TRIGGERS
-- ============================================================================

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$ language 'plpgsql';

-- Add updated_at triggers for new tables
CREATE TRIGGER update_youtube_videos_updated_at 
    BEFORE UPDATE ON youtube_videos 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_prompt_overrides_updated_at 
    BEFORE UPDATE ON user_prompt_overrides 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_platform_default_prompts_updated_at 
    BEFORE UPDATE ON platform_default_prompts 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_banner_settings_updated_at 
    BEFORE UPDATE ON user_banner_settings 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_banner_generation_prompts_updated_at 
    BEFORE UPDATE ON banner_generation_prompts 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- PHASE 5: INSERT DEFAULT DATA
-- ============================================================================

-- 5.1: Insert default platform prompts
INSERT INTO platform_default_prompts (prompt_type, prompt_name, prompt_content, version, is_active) VALUES
('article_generation', 'Default Article Generation', 'Generate a comprehensive article based on the provided video transcript. Focus on creating valuable, engaging content that matches the user''s brand voice and strategic goals.', 1, true),
('seo_enhancement', 'Default SEO Enhancement', 'Enhance the provided article for SEO optimization. Add relevant keywords, improve structure, and ensure the content is search engine friendly while maintaining readability.', 1, true),
('banner_generation', 'Default Banner Generation', 'Create an eye-catching banner image for the article. Use modern design principles, appropriate colors, and ensure the text is readable and engaging.', 1, true),
('preview_generation', 'Default Preview Generation', 'Analyze the video content and generate a strategic preview including title suggestions, summary, and strategic fit assessment.', 1, true)
ON CONFLICT (prompt_type, prompt_name, version) DO NOTHING;

-- ============================================================================
-- PHASE 6: CREATE HELPER FUNCTIONS
-- ============================================================================

-- 6.1: Function to get pipeline statistics
CREATE OR REPLACE FUNCTION get_pipeline_statistics(p_user_id UUID DEFAULT NULL)
RETURNS TABLE (
    stage_name TEXT,
    total_items BIGINT,
    pending_items BIGINT,
    completed_items BIGINT,
    error_items BIGINT,
    avg_processing_time_minutes NUMERIC
) AS $
BEGIN
    RETURN QUERY
    -- Stage 1-2: Video Discovery
    SELECT 
        'Video Discovery'::TEXT as stage_name,
        COUNT(*)::BIGINT as total_items,
        COUNT(*) FILTER (WHERE processing_status IN ('discovered'))::BIGINT as pending_items,
        COUNT(*) FILTER (WHERE processing_status IN ('analyzed', 'preview_generated'))::BIGINT as completed_items,
        COUNT(*) FILTER (WHERE processing_status = 'error')::BIGINT as error_items,
        0::NUMERIC as avg_processing_time_minutes
    FROM youtube_videos yv
    JOIN youtube_channels yc ON yv.channel_id = yc.id
    WHERE (p_user_id IS NULL OR yc.user_id = p_user_id)
    
    UNION ALL
    
    -- Stage 3: Preview Generation
    SELECT 
        'Preview Generation'::TEXT as stage_name,
        COUNT(*)::BIGINT as total_items,
        COUNT(*) FILTER (WHERE status = 'pending')::BIGINT as pending_items,
        COUNT(*) FILTER (WHERE status IN ('approved', 'completed'))::BIGINT as completed_items,
        COUNT(*) FILTER (WHERE status IN ('rejected', 'failed'))::BIGINT as error_items,
        COALESCE(AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/60) FILTER (WHERE status = 'completed'), 0)::NUMERIC as avg_processing_time_minutes
    FROM article_previews
    WHERE (p_user_id IS NULL OR user_id = p_user_id)
    
    UNION ALL
    
    -- Stage 4-9: Article Generation
    SELECT 
        'Article Generation'::TEXT as stage_name,
        COUNT(*)::BIGINT as total_items,
        COUNT(*) FILTER (WHERE status IN ('queued', 'generating'))::BIGINT as pending_items,
        COUNT(*) FILTER (WHERE status IN ('awaiting_final_approval', 'published'))::BIGINT as completed_items,
        COUNT(*) FILTER (WHERE status = 'rejected')::BIGINT as error_items,
        COALESCE(AVG(EXTRACT(EPOCH FROM (full_article_generated_at - created_at))/60) FILTER (WHERE full_article_generated_at IS NOT NULL), 0)::NUMERIC as avg_processing_time_minutes
    FROM articles
    WHERE (p_user_id IS NULL OR user_id = p_user_id);
END;
$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6.2: Function to find stuck pipeline items
CREATE OR REPLACE FUNCTION find_stuck_pipeline_items(p_user_id UUID DEFAULT NULL)
RETURNS TABLE (
    item_type TEXT,
    item_id UUID,
    status TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    minutes_stuck NUMERIC,
    recommended_action TEXT
) AS $
BEGIN
    RETURN QUERY
    -- Stuck previews
    SELECT 
        'article_preview'::TEXT as item_type,
        ap.id as item_id,
        ap.status,
        ap.created_at,
        EXTRACT(EPOCH FROM (NOW() - ap.created_at))/60 as minutes_stuck,
        'Review and approve/reject preview'::TEXT as recommended_action
    FROM article_previews ap
    WHERE ap.status = 'pending' 
        AND ap.created_at < NOW() - INTERVAL '7 days'
        AND (p_user_id IS NULL OR ap.user_id = p_user_id)
    
    UNION ALL
    
    -- Stuck articles
    SELECT 
        'article'::TEXT as item_type,
        a.id as item_id,
        a.status,
        a.created_at,
        EXTRACT(EPOCH FROM (NOW() - a.created_at))/60 as minutes_stuck,
        'Check article generation process'::TEXT as recommended_action
    FROM articles a
    WHERE a.status = 'generating' 
        AND a.created_at < NOW() - INTERVAL '2 hours'
        AND (p_user_id IS NULL OR a.user_id = p_user_id)
    
    UNION ALL
    
    -- Old awaiting approval
    SELECT 
        'article'::TEXT as item_type,
        a.id as item_id,
        a.status,
        a.created_at,
        EXTRACT(EPOCH FROM (NOW() - COALESCE(a.full_article_generated_at, a.created_at)))/60 as minutes_stuck,
        'Review and approve/reject article'::TEXT as recommended_action
    FROM articles a
    WHERE a.status = 'awaiting_final_approval' 
        AND COALESCE(a.full_article_generated_at, a.created_at) < NOW() - INTERVAL '7 days'
        AND (p_user_id IS NULL OR a.user_id = p_user_id);
END;
$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PHASE 7: GRANT PERMISSIONS
-- ============================================================================

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_pipeline_statistics(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION find_stuck_pipeline_items(UUID) TO authenticated;

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

SELECT 
    '🎉 PIPELINE SCHEMA FIX COMPLETE' as message,
    'All missing tables and columns have been created' as status,
    'Run validate-pipeline.sql again to verify fixes' as next_step,
    NOW() as completed_at;