-- Enhanced Pipeline Dashboard - Database Schema Updates
-- SAFETY FIRST: Run these queries to check existing schema before making changes

-- Check existing schema for article_previews
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'article_previews'
ORDER BY ordinal_position;

-- Check existing schema for articles
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'articles'
ORDER BY ordinal_position;

-- Only add columns that don't exist - SAFETY CHECK
DO $$
BEGIN
    -- Check and add columns to article_previews
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_previews' AND column_name = 'priority') THEN
        ALTER TABLE article_previews ADD COLUMN priority TEXT DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low'));
        RAISE NOTICE 'Added priority column to article_previews';
    ELSE
        RAISE NOTICE 'priority column already exists in article_previews';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_previews' AND column_name = 'ai_confidence_score') THEN
        ALTER TABLE article_previews ADD COLUMN ai_confidence_score DECIMAL(3,2) DEFAULT 0.00;
        RAISE NOTICE 'Added ai_confidence_score column to article_previews';
    ELSE
        RAISE NOTICE 'ai_confidence_score column already exists in article_previews';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_previews' AND column_name = 'customer_tier') THEN
        ALTER TABLE article_previews ADD COLUMN customer_tier TEXT;
        RAISE NOTICE 'Added customer_tier column to article_previews';
    ELSE
        RAISE NOTICE 'customer_tier column already exists in article_previews';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'article_previews' AND column_name = 'estimated_word_count') THEN
        ALTER TABLE article_previews ADD COLUMN estimated_word_count INTEGER;
        RAISE NOTICE 'Added estimated_word_count column to article_previews';
    ELSE
        RAISE NOTICE 'estimated_word_count column already exists in article_previews';
    END IF;

    -- Check and add columns to articles
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'priority') THEN
        ALTER TABLE articles ADD COLUMN priority TEXT DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low'));
        RAISE NOTICE 'Added priority column to articles';
    ELSE
        RAISE NOTICE 'priority column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'tags') THEN
        ALTER TABLE articles ADD COLUMN tags TEXT[] DEFAULT '{}';
        RAISE NOTICE 'Added tags column to articles';
    ELSE
        RAISE NOTICE 'tags column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'seo_score') THEN
        ALTER TABLE articles ADD COLUMN seo_score DECIMAL(3,2) DEFAULT 0.00;
        RAISE NOTICE 'Added seo_score column to articles';
    ELSE
        RAISE NOTICE 'seo_score column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'processing_time_seconds') THEN
        ALTER TABLE articles ADD COLUMN processing_time_seconds INTEGER;
        RAISE NOTICE 'Added processing_time_seconds column to articles';
    ELSE
        RAISE NOTICE 'processing_time_seconds column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'customer_tier') THEN
        ALTER TABLE articles ADD COLUMN customer_tier TEXT;
        RAISE NOTICE 'Added customer_tier column to articles';
    ELSE
        RAISE NOTICE 'customer_tier column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'performance_metrics') THEN
        ALTER TABLE articles ADD COLUMN performance_metrics JSONB DEFAULT '{}';
        RAISE NOTICE 'Added performance_metrics column to articles';
    ELSE
        RAISE NOTICE 'performance_metrics column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'word_count') THEN
        ALTER TABLE articles ADD COLUMN word_count INTEGER;
        RAISE NOTICE 'Added word_count column to articles';
    ELSE
        RAISE NOTICE 'word_count column already exists in articles';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'articles' AND column_name = 'featured_image_url') THEN
        ALTER TABLE articles ADD COLUMN featured_image_url TEXT;
        RAISE NOTICE 'Added featured_image_url column to articles';
    ELSE
        RAISE NOTICE 'featured_image_url column already exists in articles';
    END IF;
END $$;

-- Verify the changes
SELECT 'Schema update completed successfully!' as status;

-- Show final schema for verification
SELECT 'Final article_previews schema:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'article_previews'
ORDER BY ordinal_position;

SELECT 'Final articles schema:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'articles'
ORDER BY ordinal_position;

-- NOTE: Indexes need to be created separately due to CONCURRENTLY limitation
-- Run the create_pipeline_indexes.sql script after this one
