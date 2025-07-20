-- STEP 2: Recreate the articles_with_video_info view for your published site

CREATE VIEW articles_with_video_info AS
SELECT 
    a.id,
    a.customer_id,
    a.title,
    a.content,
    a.excerpt,
    a.source_channel_id,
    a.wordpress_post_id,
    a.analytics_data,
    a.created_at,
    a.published_at,
    a.enhanced_by,
    a.enhanced_at,
    a.workflow_stage,
    a.scheduled_publish_date,
    a.auto_publish_enabled,
    a.publish_frequency,
    a.final_approval_at,
    a.queued_for_generation_at,
    a.full_article_generated_at,
    a.scheduled_publish_at,
    a.banner_id,
    a.status,
    a.preview_id,
    a.featured_image_url,
    a.video_id,
    -- Add video info from article_previews
    ap.strategic_fit,
    ap.strategic_value,
    ap.summary as preview_summary,
    ap.suggested_title as video_title,
    CASE 
        WHEN a.video_id IS NOT NULL THEN 'https://www.youtube.com/watch?v=' || a.video_id
        ELSE NULL
    END as video_url
FROM articles a
LEFT JOIN article_previews ap ON a.preview_id = ap.id;

-- Fix youtube_api_keys structure if needed
DO $$
BEGIN
    -- Check if user_id column exists (it shouldn't for your live site)
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'youtube_api_keys' 
               AND column_name = 'user_id' 
               AND table_schema = 'public') THEN
        
        -- Remove the problematic user_id column and constraint
        ALTER TABLE youtube_api_keys DROP CONSTRAINT IF EXISTS unique_user_active_youtube_key;
        ALTER TABLE youtube_api_keys DROP COLUMN IF EXISTS user_id;
        
        -- Ensure customer_id exists and has proper constraint
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'youtube_api_keys' 
                       AND column_name = 'customer_id' 
                       AND table_schema = 'public') THEN
            ALTER TABLE youtube_api_keys ADD COLUMN customer_id UUID REFERENCES customers(id);
        END IF;
    END IF;
END
$$;

-- Clean up any other tables that might cause issues
DROP TABLE IF EXISTS user_wp_credentials CASCADE;