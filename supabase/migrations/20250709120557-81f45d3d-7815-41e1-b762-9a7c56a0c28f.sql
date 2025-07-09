-- Add YouTube duration settings to system_controls table
INSERT INTO public.system_controls (setting_key, setting_value, description) 
VALUES 
  ('youtube_min_duration_seconds', '240', 'Minimum video duration in seconds for article generation (currently 4 minutes)'),
  ('youtube_shorts_max_duration_seconds', '60', 'Maximum duration in seconds to classify as YouTube Shorts (auto-rejected)'),
  ('youtube_max_duration_seconds', '7200', 'Maximum video duration in seconds for processing (currently 2 hours)')
ON CONFLICT (setting_key) DO UPDATE SET
  setting_value = EXCLUDED.setting_value,
  description = EXCLUDED.description,
  updated_at = NOW();