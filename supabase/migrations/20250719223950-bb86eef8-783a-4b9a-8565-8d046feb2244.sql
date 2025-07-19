-- Clean database for fresh pipeline testing
-- This will remove all articles, previews, and related data

-- Delete from tables that might reference articles first
DELETE FROM processing_events;
DELETE FROM notifications WHERE type IN ('article_preview', 'final_approval', 'banner_generation', 'publishing_queue');
DELETE FROM publishing_queue;
DELETE FROM article_banners;

-- Delete all article previews
DELETE FROM article_previews;

-- Delete all articles
DELETE FROM articles;

-- Reset any auto-increment sequences if needed
-- (UUID primary keys don't need this, but including for completeness)

-- Optional: Clean up any orphaned customer data
-- (Keeping customers table intact as it contains user settings)