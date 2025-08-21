-- PHASE 1: COMPLETE REMOVAL OF OLD APPROVAL SYSTEM
-- Run this in your Supabase SQL Editor

-- Drop ALL old approval functions
DROP FUNCTION IF EXISTS approve_preview_safely(UUID);
DROP FUNCTION IF EXISTS trigger_article_generation_directly(UUID);
DROP FUNCTION IF EXISTS bulk_approve_previews(UUID[]);
DROP FUNCTION IF EXISTS enhanced_approval_workflow(UUID, TEXT);
DROP FUNCTION IF EXISTS approve_preview_with_enhancement(UUID);
DROP FUNCTION IF EXISTS validate_preview_approval(UUID);
DROP FUNCTION IF EXISTS generate_article_content_directly(UUID);

-- Drop ALL old triggers
DROP TRIGGER IF EXISTS articles_generation_trigger_insert ON articles;
DROP TRIGGER IF EXISTS articles_generation_trigger_update ON articles;
DROP TRIGGER IF EXISTS trigger_article_generation ON articles;
DROP TRIGGER IF EXISTS approval_status_trigger ON article_previews;

-- Clean Database Schema - Remove approval-related columns from article_previews
ALTER TABLE article_previews 
DROP COLUMN IF EXISTS status,
DROP COLUMN IF EXISTS approved_at,
DROP COLUMN IF EXISTS generation_article_id,
DROP COLUMN IF EXISTS moved_to_generation_at,
DROP COLUMN IF EXISTS approval_user_id,
DROP COLUMN IF EXISTS customer_id;

-- Add new clean columns
ALTER TABLE article_previews
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS article_id UUID REFERENCES articles(id);

-- Clean articles table
ALTER TABLE articles 
DROP COLUMN IF EXISTS preview_id,
DROP COLUMN IF EXISTS queued_for_generation_at,
DROP COLUMN IF EXISTS customer_id,
DROP COLUMN IF EXISTS approval_source;

-- Remove approval-related indexes
DROP INDEX IF EXISTS idx_article_previews_status;
DROP INDEX IF EXISTS idx_article_previews_approved_at;
DROP INDEX IF EXISTS idx_articles_preview_id;

-- Add new indexes for clean system
CREATE INDEX IF NOT EXISTS idx_article_previews_processed_at ON article_previews(processed_at);
CREATE INDEX IF NOT EXISTS idx_article_previews_article_id ON article_previews(article_id);
CREATE INDEX IF NOT EXISTS idx_articles_workflow_stage ON articles(workflow_stage);

SELECT 'Phase 1 cleanup completed successfully!' as status;