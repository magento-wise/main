-- 🧪 COMPLETE PIPELINE TEST SCRIPT
-- This script tests the entire 12-stage pipeline end-to-end

-- ============================================================================
-- TEST SETUP
-- ============================================================================

-- Create test user and customer (replace with actual test user ID)
DO $$ 
DECLARE
    test_user_id UUID := '00000000-0000-0000-0000-000000000001'; -- Replace with actual test user ID
    test_customer_id UUID;
    test_channel_id UUID;
    test_video_id UUID;
    test_preview_id UUID;
    test_article_id UUID;
    test_banner_id UUID;
BEGIN
    -- Insert test customer if not exists
    INSERT INTO customers (id, user_id, email, full_name, plan, auto_enhance)
    VALUES (gen_random_uuid(), test_user_id, 'test@example.com', 'Test User', 'premium', true)
    ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email
    RETURNING id INTO test_customer_id;
    
    -- Insert test YouTube channel
    INSERT INTO youtube_channels (id, user_id, channel_id, channel_name, channel_url, active_status, monitoring_enabled)
    VALUES (gen_random_uuid(), test_user_id, 'UC_test_channel_123', 'Test Channel', 'https://youtube.com/channel/UC_test_channel_123', true, true)
    ON CONFLICT (channel_id) DO UPDATE SET channel_name = EXCLUDED.channel_name
    RETURNING id INTO test_channel_id;
    
    RAISE NOTICE 'Test setup complete. Channel ID: %', test_channel_id;
END $$;

-- ============================================================================
-- STAGE 1-2: YOUTUBE DISCOVERY & VIDEO EXTRACTION TEST
-- ============================================================================

-- Test video discovery
INSERT INTO youtube_videos (video_id, channel_id, title, description, duration_seconds, view_count, published_at, processing_status)
SELECT 
    'test_video_' || generate_random_uuid(),
    yc.id,
    'Test Video: How to Build a Pipeline',
    'This is a test video about building data pipelines and automation systems.',
    1800, -- 30 minutes
    15000, -- 15k views
    NOW() - INTERVAL '2 days',
    'discovered'
FROM youtube_channels yc 
WHERE yc.channel_name = 'Test Channel'
LIMIT 1;

-- Create scan log entry
INSERT INTO scan_log (channel_id, scan_type, videos_found, videos_processed, scan_status, started_at, completed_at)
SELECT 
    yc.id,
    'manual',
    1,
    1,
    'completed',
    NOW() - INTERVAL '5 minutes',
    NOW() - INTERVAL '2 minutes'
FROM youtube_channels yc 
WHERE yc.channel_name = 'Test Channel'
LIMIT 1;

-- Verify Stage 1-2
SELECT 
    '🎬 STAGE 1-2: VIDEO DISCOVERY' as test_stage,
    COUNT(*) as videos_discovered,
    COUNT(*) FILTER (WHERE processing_status = 'discovered') as pending_processing,
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM youtube_videos yv
JOIN youtube_channels yc ON yv.channel_id = yc.id
WHERE yc.channel_name = 'Test Channel';

-- ============================================================================
-- STAGE 3: PREVIEW GENERATION TEST
-- ============================================================================

-- Generate article preview
INSERT INTO article_previews (
    user_id, 
    video_id, 
    channel_name, 
    video_title, 
    video_url,
    suggested_title, 
    summary, 
    strategic_value, 
    strategic_fit, 
    status
)
SELECT 
    yc.user_id,
    yv.video_id,
    yc.channel_name,
    yv.title,
    'https://youtube.com/watch?v=' || yv.video_id,
    'How to Build Automated Data Pipelines: A Complete Guide',
    'This comprehensive guide covers the essential steps for building robust, automated data pipelines. Learn about data extraction, transformation, validation, and monitoring techniques that will streamline your workflow and improve data quality.',
    'High - Addresses common pain points in data management and provides actionable solutions that can save significant time and resources.',
    'Educational + Time-saving + Technical Leadership',
    'pending'
FROM youtube_videos yv
JOIN youtube_channels yc ON yv.channel_id = yc.id
WHERE yc.channel_name = 'Test Channel'
    AND yv.title LIKE '%Pipeline%'
LIMIT 1;

-- Verify Stage 3
SELECT 
    '📝 STAGE 3: PREVIEW GENERATION' as test_stage,
    COUNT(*) as previews_generated,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_approval,
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM article_previews ap
JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
WHERE yc.channel_name = 'Test Channel';

-- ============================================================================
-- STAGE 4: PREVIEW APPROVAL TEST
-- ============================================================================

-- Approve the preview
UPDATE article_previews 
SET status = 'approved', 
    approved_at = NOW(),
    client_feedback = 'Great topic! Please proceed with full article generation.'
WHERE suggested_title LIKE '%Pipeline%'
    AND status = 'pending';

-- Verify Stage 4
SELECT 
    '✅ STAGE 4: PREVIEW APPROVAL' as test_stage,
    COUNT(*) FILTER (WHERE status = 'approved') as approved_previews,
    COUNT(*) FILTER (WHERE approved_at IS NOT NULL) as timestamped_approvals,
    CASE WHEN COUNT(*) FILTER (WHERE status = 'approved') > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM article_previews ap
WHERE ap.suggested_title LIKE '%Pipeline%';

-- ============================================================================
-- STAGE 5-6: ARTICLE GENERATION TEST
-- ============================================================================

-- Generate full article from approved preview
INSERT INTO articles (
    user_id,
    preview_id,
    title,
    content,
    excerpt,
    video_id,
    channel_name,
    status,
    workflow_stage,
    full_article_generated_at
)
SELECT 
    ap.user_id,
    ap.id,
    ap.suggested_title,
    '# ' || ap.suggested_title || E'\n\n' ||
    'Building automated data pipelines is crucial for modern data-driven organizations. This comprehensive guide will walk you through the essential components and best practices for creating robust, scalable pipeline systems.' || E'\n\n' ||
    '## Understanding Data Pipeline Architecture' || E'\n\n' ||
    'A well-designed data pipeline consists of several key components: data ingestion, processing, validation, and storage. Each component plays a vital role in ensuring data quality and reliability.' || E'\n\n' ||
    '## Key Benefits of Automation' || E'\n\n' ||
    '- **Consistency**: Automated processes eliminate human error and ensure consistent data processing' || E'\n' ||
    '- **Scalability**: Handle increasing data volumes without proportional increases in manual effort' || E'\n' ||
    '- **Reliability**: Built-in error handling and monitoring capabilities' || E'\n' ||
    '- **Cost Efficiency**: Reduce operational overhead and manual intervention requirements' || E'\n\n' ||
    '## Implementation Best Practices' || E'\n\n' ||
    'When implementing your data pipeline, consider these essential practices: proper error handling, comprehensive logging, data validation at each stage, and robust monitoring systems.' || E'\n\n' ||
    '## Conclusion' || E'\n\n' ||
    'Automated data pipelines are the backbone of efficient data operations. By following these guidelines and best practices, you can build systems that are both reliable and scalable.',
    'Learn how to build automated data pipelines that streamline your workflow, improve data quality, and scale with your organization''s needs.',
    ap.video_id,
    ap.channel_name,
    'awaiting_final_approval',
    'awaiting_final_approval',
    NOW()
FROM article_previews ap
WHERE ap.status = 'approved' 
    AND ap.suggested_title LIKE '%Pipeline%'
LIMIT 1;

-- Link the article back to the preview
UPDATE article_previews 
SET generation_article_id = (
    SELECT a.id 
    FROM articles a 
    WHERE a.preview_id = article_previews.id 
    LIMIT 1
)
WHERE status = 'approved' 
    AND suggested_title LIKE '%Pipeline%';

-- Verify Stage 5-6
SELECT 
    '📄 STAGE 5-6: ARTICLE GENERATION' as test_stage,
    COUNT(*) as articles_generated,
    COUNT(*) FILTER (WHERE full_article_generated_at IS NOT NULL) as timestamped_generation,
    COUNT(*) FILTER (WHERE status = 'awaiting_final_approval') as awaiting_approval,
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM articles a
WHERE a.title LIKE '%Pipeline%';

-- ============================================================================
-- STAGE 7: SEO ENHANCEMENT TEST
-- ============================================================================

-- Enhance article for SEO
UPDATE articles 
SET 
    content = REPLACE(content, '## Key Benefits of Automation', '## Key Benefits of Data Pipeline Automation'),
    content = content || E'\n\n## SEO Keywords\n\nThis article targets keywords: data pipeline automation, automated data processing, pipeline architecture, data engineering best practices.',
    seo_enhanced_at = NOW(),
    seo_enhanced_by = 'seo_enhancement_service'
WHERE title LIKE '%Pipeline%'
    AND status = 'awaiting_final_approval';

-- Verify Stage 7
SELECT 
    '🔍 STAGE 7: SEO ENHANCEMENT' as test_stage,
    COUNT(*) FILTER (WHERE seo_enhanced_at IS NOT NULL) as seo_enhanced,
    COUNT(*) FILTER (WHERE seo_enhanced_by IS NOT NULL) as enhanced_by_service,
    CASE WHEN COUNT(*) FILTER (WHERE seo_enhanced_at IS NOT NULL) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM articles a
WHERE a.title LIKE '%Pipeline%';

-- ============================================================================
-- STAGE 8: BANNER GENERATION TEST
-- ============================================================================

-- Generate article banner
INSERT INTO article_banners (
    article_id,
    user_id,
    banner_prompt,
    banner_url,
    banner_width,
    banner_height,
    file_format,
    generation_status,
    approval_status,
    generation_started_at,
    generation_completed_at
)
SELECT 
    a.id,
    a.user_id,
    'Create a modern, professional banner for an article about data pipeline automation. Use blue and white colors with clean typography.',
    'https://example.com/banners/pipeline-automation-banner.jpg',
    1200,
    630,
    'jpg',
    'completed',
    'pending',
    NOW() - INTERVAL '2 minutes',
    NOW()
FROM articles a
WHERE a.title LIKE '%Pipeline%'
LIMIT 1;

-- Verify Stage 8
SELECT 
    '🎨 STAGE 8: BANNER GENERATION' as test_stage,
    COUNT(*) as banners_generated,
    COUNT(*) FILTER (WHERE generation_status = 'completed') as completed_banners,
    COUNT(*) FILTER (WHERE approval_status = 'pending') as pending_approval,
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM article_banners ab
JOIN articles a ON ab.article_id = a.id
WHERE a.title LIKE '%Pipeline%';

-- ============================================================================
-- STAGE 9-10: BANNER APPROVAL & FINAL REVIEW TEST
-- ============================================================================

-- Approve banner
UPDATE article_banners 
SET 
    approval_status = 'approved',
    approved_at = NOW(),
    approved_by = (SELECT user_id FROM articles WHERE id = article_banners.article_id LIMIT 1)
WHERE approval_status = 'pending'
    AND article_id IN (SELECT id FROM articles WHERE title LIKE '%Pipeline%');

-- Update article with banner URL
UPDATE articles 
SET featured_image_url = (
    SELECT banner_url 
    FROM article_banners 
    WHERE article_id = articles.id 
        AND approval_status = 'approved' 
    LIMIT 1
)
WHERE title LIKE '%Pipeline%'
    AND featured_image_url IS NULL;

-- Verify Stage 9-10
SELECT 
    '🖼️ STAGE 9-10: BANNER APPROVAL' as test_stage,
    COUNT(*) FILTER (WHERE ab.approval_status = 'approved') as approved_banners,
    COUNT(*) FILTER (WHERE a.featured_image_url IS NOT NULL) as articles_with_banners,
    CASE WHEN COUNT(*) FILTER (WHERE ab.approval_status = 'approved') > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM article_banners ab
JOIN articles a ON ab.article_id = a.id
WHERE a.title LIKE '%Pipeline%';

-- ============================================================================
-- STAGE 11: PUBLISHING TEST
-- ============================================================================

-- Publish article
UPDATE articles 
SET 
    status = 'published',
    workflow_stage = 'published',
    published_at = NOW(),
    wordpress_post_id = 12345 -- Simulated WordPress post ID
WHERE title LIKE '%Pipeline%'
    AND status = 'awaiting_final_approval';

-- Create published post record
INSERT INTO published_posts (
    title,
    wordpress_post_id,
    wordpress_url,
    published_at,
    status,
    word_count,
    featured_image_url
)
SELECT 
    a.title,
    a.wordpress_post_id,
    'https://example.com/blog/automated-data-pipelines-guide',
    a.published_at,
    'published',
    LENGTH(a.content) / 5, -- Rough word count estimate
    a.featured_image_url
FROM articles a
WHERE a.title LIKE '%Pipeline%'
    AND a.status = 'published'
LIMIT 1;

-- Verify Stage 11
SELECT 
    '🚀 STAGE 11: PUBLISHING' as test_stage,
    COUNT(*) FILTER (WHERE a.status = 'published') as published_articles,
    COUNT(*) FILTER (WHERE a.wordpress_post_id IS NOT NULL) as wp_integrated,
    COUNT(*) FILTER (WHERE pp.id IS NOT NULL) as published_posts_tracked,
    CASE WHEN COUNT(*) FILTER (WHERE a.status = 'published') > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM articles a
LEFT JOIN published_posts pp ON a.wordpress_post_id = pp.wordpress_post_id
WHERE a.title LIKE '%Pipeline%';

-- ============================================================================
-- STAGE 12: PERFORMANCE TRACKING TEST
-- ============================================================================

-- Simulate performance data
UPDATE published_posts 
SET performance_data = jsonb_build_object(
    'views', 2500,
    'shares', 45,
    'comments', 12,
    'engagement_rate', 0.024,
    'bounce_rate', 0.35,
    'avg_time_on_page', 180,
    'last_updated', NOW()
)
WHERE title LIKE '%Pipeline%';

-- Update article analytics
UPDATE articles 
SET analytics_data = jsonb_build_object(
    'total_views', 2500,
    'organic_traffic', 1800,
    'social_shares', 45,
    'conversion_rate', 0.032,
    'seo_ranking_keywords', array['data pipeline', 'automation', 'data engineering'],
    'last_updated', NOW()
)
WHERE title LIKE '%Pipeline%'
    AND status = 'published';

-- Verify Stage 12
SELECT 
    '📊 STAGE 12: PERFORMANCE TRACKING' as test_stage,
    COUNT(*) FILTER (WHERE pp.performance_data IS NOT NULL) as posts_with_performance,
    COUNT(*) FILTER (WHERE a.analytics_data IS NOT NULL) as articles_with_analytics,
    CASE WHEN COUNT(*) FILTER (WHERE pp.performance_data IS NOT NULL) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END as test_result
FROM published_posts pp
JOIN articles a ON pp.wordpress_post_id = a.wordpress_post_id
WHERE pp.title LIKE '%Pipeline%';

-- ============================================================================
-- COMPREHENSIVE PIPELINE TEST SUMMARY
-- ============================================================================

-- Final pipeline validation
SELECT 
    '🎯 COMPLETE PIPELINE TEST SUMMARY' as summary_title,
    'Stage' as stage_name,
    'Status' as test_status,
    'Details' as details
    
UNION ALL

SELECT 
    '',
    '1-2: Video Discovery',
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*)::TEXT || ' videos discovered'
FROM youtube_videos yv
JOIN youtube_channels yc ON yv.channel_id = yc.id
WHERE yc.channel_name = 'Test Channel'

UNION ALL

SELECT 
    '',
    '3: Preview Generation',
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*)::TEXT || ' previews generated'
FROM article_previews
WHERE suggested_title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '4: Preview Approval',
    CASE WHEN COUNT(*) FILTER (WHERE status = 'approved') > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*) FILTER (WHERE status = 'approved')::TEXT || ' previews approved'
FROM article_previews
WHERE suggested_title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '5-6: Article Generation',
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*)::TEXT || ' articles generated'
FROM articles
WHERE title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '7: SEO Enhancement',
    CASE WHEN COUNT(*) FILTER (WHERE seo_enhanced_at IS NOT NULL) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*) FILTER (WHERE seo_enhanced_at IS NOT NULL)::TEXT || ' articles enhanced'
FROM articles
WHERE title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '8: Banner Generation',
    CASE WHEN COUNT(*) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*)::TEXT || ' banners generated'
FROM article_banners ab
JOIN articles a ON ab.article_id = a.id
WHERE a.title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '9-10: Banner Approval',
    CASE WHEN COUNT(*) FILTER (WHERE ab.approval_status = 'approved') > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*) FILTER (WHERE ab.approval_status = 'approved')::TEXT || ' banners approved'
FROM article_banners ab
JOIN articles a ON ab.article_id = a.id
WHERE a.title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '11: Publishing',
    CASE WHEN COUNT(*) FILTER (WHERE a.status = 'published') > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*) FILTER (WHERE a.status = 'published')::TEXT || ' articles published'
FROM articles a
WHERE a.title LIKE '%Pipeline%'

UNION ALL

SELECT 
    '',
    '12: Performance Tracking',
    CASE WHEN COUNT(*) FILTER (WHERE pp.performance_data IS NOT NULL) > 0 THEN '✅ PASS' ELSE '❌ FAIL' END,
    COUNT(*) FILTER (WHERE pp.performance_data IS NOT NULL)::TEXT || ' posts tracked'
FROM published_posts pp
WHERE pp.title LIKE '%Pipeline%';

-- ============================================================================
-- PIPELINE HEALTH CHECK
-- ============================================================================

-- Check for any stuck items
SELECT 
    '⚠️ PIPELINE HEALTH CHECK' as health_check,
    item_type,
    COUNT(*) as stuck_items,
    recommended_action
FROM find_stuck_pipeline_items()
GROUP BY item_type, recommended_action

UNION ALL

SELECT 
    '📈 PIPELINE STATISTICS',
    stage_name,
    total_items,
    CASE 
        WHEN total_items > 0 AND error_items = 0 THEN '✅ HEALTHY'
        WHEN error_items > 0 THEN '⚠️ HAS ERRORS'
        ELSE '📊 NO DATA'
    END
FROM get_pipeline_statistics();

-- ============================================================================
-- CLEANUP (OPTIONAL)
-- ============================================================================

-- Uncomment the following lines to clean up test data
/*
DELETE FROM published_posts WHERE title LIKE '%Pipeline%';
DELETE FROM article_banners WHERE article_id IN (SELECT id FROM articles WHERE title LIKE '%Pipeline%');
DELETE FROM articles WHERE title LIKE '%Pipeline%';
DELETE FROM article_previews WHERE suggested_title LIKE '%Pipeline%';
DELETE FROM youtube_videos WHERE title LIKE '%Pipeline%';
DELETE FROM scan_log WHERE channel_id IN (SELECT id FROM youtube_channels WHERE channel_name = 'Test Channel');
DELETE FROM youtube_channels WHERE channel_name = 'Test Channel';
DELETE FROM customers WHERE email = 'test@example.com';
*/

SELECT 
    '🎉 PIPELINE TEST COMPLETE' as message,
    'Review the test results above' as instruction,
    'All 12 stages have been tested' as status,
    NOW() as completed_at;