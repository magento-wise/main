-- Add setting to exclude YouTube Shorts from article processing
INSERT INTO public.system_controls (setting_key, setting_value, description) 
VALUES (
  'youtube_exclude_shorts', 
  'false'::jsonb, 
  'When enabled, YouTube Shorts (videos under the shorts duration limit) will be excluded from article processing'
) ON CONFLICT (setting_key) DO NOTHING;