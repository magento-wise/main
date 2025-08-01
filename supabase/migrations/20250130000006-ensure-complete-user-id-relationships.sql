-- Ensure complete user_id relationships and RLS policies
-- This migration ensures all tables have proper RLS policies and foreign key relationships

-- 1. Add RLS policies for all tables that were transformed

-- ai_service_usage RLS policies
DROP POLICY IF EXISTS "Users can view their own usage" ON public.ai_service_usage;
CREATE POLICY "Users can view their own usage" ON public.ai_service_usage
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own usage" ON public.ai_service_usage;
CREATE POLICY "Users can insert their own usage" ON public.ai_service_usage
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- article_banners RLS policies
DROP POLICY IF EXISTS "Users can view their own banners" ON public.article_banners;
CREATE POLICY "Users can view their own banners" ON public.article_banners
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own banners" ON public.article_banners;
CREATE POLICY "Users can insert their own banners" ON public.article_banners
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own banners" ON public.article_banners;
CREATE POLICY "Users can update their own banners" ON public.article_banners
    FOR UPDATE USING (auth.uid() = user_id);

-- notifications RLS policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own notifications" ON public.notifications;
CREATE POLICY "Users can insert their own notifications" ON public.notifications
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- platform_connections RLS policies
DROP POLICY IF EXISTS "Users can view their own connections" ON public.platform_connections;
CREATE POLICY "Users can view their own connections" ON public.platform_connections
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own connections" ON public.platform_connections;
CREATE POLICY "Users can insert their own connections" ON public.platform_connections
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own connections" ON public.platform_connections;
CREATE POLICY "Users can update their own connections" ON public.platform_connections
    FOR UPDATE USING (auth.uid() = user_id);

-- reviews RLS policies
DROP POLICY IF EXISTS "Users can view their own reviews" ON public.reviews;
CREATE POLICY "Users can view their own reviews" ON public.reviews
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own reviews" ON public.reviews;
CREATE POLICY "Users can insert their own reviews" ON public.reviews
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own reviews" ON public.reviews;
CREATE POLICY "Users can update their own reviews" ON public.reviews
    FOR UPDATE USING (auth.uid() = user_id);

-- seo_keywords RLS policies
DROP POLICY IF EXISTS "Users can view their own keywords" ON public.seo_keywords;
CREATE POLICY "Users can view their own keywords" ON public.seo_keywords
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own keywords" ON public.seo_keywords;
CREATE POLICY "Users can insert their own keywords" ON public.seo_keywords
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own keywords" ON public.seo_keywords;
CREATE POLICY "Users can update their own keywords" ON public.seo_keywords
    FOR UPDATE USING (auth.uid() = user_id);

-- support_tickets RLS policies
DROP POLICY IF EXISTS "Users can view their own tickets" ON public.support_tickets;
CREATE POLICY "Users can view their own tickets" ON public.support_tickets
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own tickets" ON public.support_tickets;
CREATE POLICY "Users can insert their own tickets" ON public.support_tickets
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own tickets" ON public.support_tickets;
CREATE POLICY "Users can update their own tickets" ON public.support_tickets
    FOR UPDATE USING (auth.uid() = user_id);

-- token_transactions RLS policies
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.token_transactions;
CREATE POLICY "Users can view their own transactions" ON public.token_transactions
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own transactions" ON public.token_transactions;
CREATE POLICY "Users can insert their own transactions" ON public.token_transactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- user_banner_settings RLS policies
DROP POLICY IF EXISTS "Users can view their own banner settings" ON public.user_banner_settings;
CREATE POLICY "Users can view their own banner settings" ON public.user_banner_settings
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own banner settings" ON public.user_banner_settings;
CREATE POLICY "Users can insert their own banner settings" ON public.user_banner_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own banner settings" ON public.user_banner_settings;
CREATE POLICY "Users can update their own banner settings" ON public.user_banner_settings
    FOR UPDATE USING (auth.uid() = user_id);

-- processing_events RLS policies
DROP POLICY IF EXISTS "Users can view their own events" ON public.processing_events;
CREATE POLICY "Users can view their own events" ON public.processing_events
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own events" ON public.processing_events;
CREATE POLICY "Users can insert their own events" ON public.processing_events
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 2. Update unique constraints to use user_id instead of customer_id

-- Update seo_keywords unique constraint
DROP INDEX IF EXISTS seo_keywords_customer_id_keyword_text_key;
CREATE UNIQUE INDEX seo_keywords_user_id_keyword_text_key ON public.seo_keywords(user_id, keyword_text);

-- Update youtube_channels unique constraint (if it exists)
DROP INDEX IF EXISTS youtube_channels_customer_id_channel_id_key;
CREATE UNIQUE INDEX youtube_channels_user_id_channel_id_key ON public.youtube_channels(user_id, channel_id);

-- 3. Create helper functions for data migration and validation

-- Function to validate user_id relationships
CREATE OR REPLACE FUNCTION validate_user_id_relationships()
RETURNS TABLE(table_name text, record_count bigint, orphaned_count bigint) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        'youtube_channels'::text as table_name,
        COUNT(*) as record_count,
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users)) as orphaned_count
    FROM public.youtube_channels
    UNION ALL
    SELECT 
        'articles'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.articles
    UNION ALL
    SELECT 
        'ai_service_usage'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.ai_service_usage
    UNION ALL
    SELECT 
        'article_banners'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.article_banners
    UNION ALL
    SELECT 
        'notifications'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.notifications
    UNION ALL
    SELECT 
        'platform_connections'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.platform_connections
    UNION ALL
    SELECT 
        'reviews'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.reviews
    UNION ALL
    SELECT 
        'seo_keywords'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.seo_keywords
    UNION ALL
    SELECT 
        'support_tickets'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.support_tickets
    UNION ALL
    SELECT 
        'token_transactions'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.token_transactions
    UNION ALL
    SELECT 
        'user_banner_settings'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.user_banner_settings
    UNION ALL
    SELECT 
        'processing_events'::text,
        COUNT(*),
        COUNT(*) FILTER (WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users))
    FROM public.processing_events;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up orphaned records
CREATE OR REPLACE FUNCTION cleanup_orphaned_user_records()
RETURNS void AS $$
BEGIN
    -- Delete records where user_id doesn't exist in auth.users
    DELETE FROM public.youtube_channels WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.articles WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.ai_service_usage WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.article_banners WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.notifications WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.platform_connections WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.reviews WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.seo_keywords WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.support_tickets WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.token_transactions WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.user_banner_settings WHERE user_id NOT IN (SELECT id FROM auth.users);
    DELETE FROM public.processing_events WHERE user_id NOT IN (SELECT id FROM auth.users);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ai_service_usage_user_id ON public.ai_service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_article_banners_user_id ON public.article_banners(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_platform_connections_user_id ON public.platform_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_user_id ON public.seo_keywords(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON public.support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_token_transactions_user_id ON public.token_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_banner_settings_user_id ON public.user_banner_settings(user_id);

-- 5. Add comments for documentation
COMMENT ON FUNCTION validate_user_id_relationships() IS 'Validates that all user_id references are valid and not orphaned';
COMMENT ON FUNCTION cleanup_orphaned_user_records() IS 'Removes records with invalid user_id references';
COMMENT ON FUNCTION get_user_id_from_customer_id(UUID) IS 'Helper function to get user_id from customer_id (legacy support)'; 