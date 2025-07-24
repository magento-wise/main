-- Drop the existing view
DROP VIEW IF EXISTS public.articles_with_video_info;

-- Recreate the view with proper security filtering
CREATE VIEW public.articles_with_video_info AS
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
    ap.strategic_fit,
    ap.strategic_value,
    ap.summary AS preview_summary,
    ap.suggested_title AS video_title,
    CASE
        WHEN (a.video_id IS NOT NULL) THEN ('https://www.youtube.com/watch?v='::text || a.video_id)
        ELSE NULL::text
    END AS video_url
FROM articles a
LEFT JOIN article_previews ap ON (a.preview_id = ap.id)
-- SECURITY: Only show articles that the current user has access to via their previews
WHERE EXISTS (
    SELECT 1 
    FROM article_previews ap2 
    WHERE ap2.generation_article_id = a.id 
    AND ap2.user_id = auth.uid()
);

-- Grant appropriate permissions
GRANT SELECT ON public.articles_with_video_info TO authenticated;

COMMENT ON VIEW public.articles_with_video_info IS 'Secure view of articles with video info that respects user permissions';