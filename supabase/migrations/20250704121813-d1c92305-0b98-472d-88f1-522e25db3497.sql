-- Add article_reviews_prompt field to global_settings in owner_config table
-- The global_settings is already a jsonb field, so we just need to document the structure
-- No schema changes needed as the field will be stored in the existing global_settings jsonb column

-- This migration adds documentation for the new article_reviews_prompt field
-- that will be stored in owner_config.global_settings jsonb column alongside
-- the existing claude_enhancement_prompt field

-- Example structure of global_settings:
-- {
--   "claude_enhancement_prompt": "...",
--   "article_reviews_prompt": "..."
-- }

-- No actual SQL changes needed as we're using the existing jsonb structure