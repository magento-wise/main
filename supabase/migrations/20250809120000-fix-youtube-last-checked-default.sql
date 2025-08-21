-- Fix youtube_channels.last_checked_at default and backfill sensible values

-- 1) Drop DEFAULT now() so new channels start with NULL last_checked_at
ALTER TABLE public.youtube_channels 
  ALTER COLUMN last_checked_at DROP DEFAULT;

-- 2) Backfill: for channels that have never processed a video, and where
--    last_checked_at was auto-set on insert (matches created_at within 5s),
--    set last_checked_at to NULL so first run fetches recent videos
UPDATE public.youtube_channels
SET last_checked_at = NULL
WHERE last_video_processed IS NULL
  AND last_checked_at IS NOT NULL
  AND ABS(EXTRACT(EPOCH FROM (last_checked_at - created_at))) <= 5;

-- 3) Optional: add a check constraint to ensure last_checked_at cannot be in the future
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_constraint 
    WHERE conname = 'chk_youtube_channels_last_checked_not_future'
  ) THEN
    ALTER TABLE public.youtube_channels
      ADD CONSTRAINT chk_youtube_channels_last_checked_not_future
      CHECK (last_checked_at IS NULL OR last_checked_at <= now());
  END IF;
END $$;


