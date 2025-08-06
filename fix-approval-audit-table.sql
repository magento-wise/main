-- Fix the approval_audit_log table structure
-- This table is required by the approve_preview_unified function

-- Create the approval_audit_log table if it doesn't exist
CREATE TABLE IF NOT EXISTS approval_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  preview_id UUID REFERENCES article_previews(id) ON DELETE CASCADE,
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  user_id UUID,
  user_id UUID,
  approval_method TEXT DEFAULT 'unified',
  processing_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processing_completed_at TIMESTAMP WITH TIME ZONE,
  processing_time_ms NUMERIC,
  priority TEXT DEFAULT 'normal',
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_approval_audit_preview_id ON approval_audit_log(preview_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_user_id ON approval_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_created_at ON approval_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_approval_audit_success ON approval_audit_log(success);

-- Add processing lock columns to article_previews if they don't exist
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS processing_lock_id UUID,
ADD COLUMN IF NOT EXISTS processing_started_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS last_processing_error TEXT;

-- Create index for processing lock
CREATE INDEX IF NOT EXISTS idx_article_previews_processing_lock ON article_previews(processing_lock_id);

-- Verify the table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'approval_audit_log'
ORDER BY ordinal_position; 