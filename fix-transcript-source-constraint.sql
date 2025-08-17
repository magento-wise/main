-- Fix transcript source constraint violation
-- This script updates existing data to match the constraint before adding it

-- First, let's see what source values currently exist
SELECT DISTINCT source, COUNT(*) as count
FROM youtube_transcript_master
GROUP BY source
ORDER BY count DESC;

-- Update any invalid or NULL source values to 'fallback'
UPDATE youtube_transcript_master
SET source = 'fallback'
WHERE source IS NULL 
   OR source = ''
   OR source NOT IN ('youtube_captions', 'youtube_auto', 'third_party', 'assemblyai', 'openai_whisper', 'fallback');

-- Now add the constraint (it should work now)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_transcript_source' AND table_name = 'youtube_transcript_master') THEN
        ALTER TABLE youtube_transcript_master ADD CONSTRAINT valid_transcript_source CHECK (source IN ('youtube_captions', 'youtube_auto', 'third_party', 'assemblyai', 'openai_whisper', 'fallback'));
    END IF;
END $$;

-- Verify the fix worked
SELECT 
  'SOURCE DISTRIBUTION AFTER FIX' as report_type,
  source,
  COUNT(*) as count
FROM youtube_transcript_master
GROUP BY source
ORDER BY count DESC;
