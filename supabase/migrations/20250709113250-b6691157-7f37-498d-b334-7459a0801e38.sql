-- Add YouTube batch processing delay settings to system_config table
ALTER TABLE public.system_config ADD COLUMN IF NOT EXISTS base_video_delay_ms integer DEFAULT 1500;
ALTER TABLE public.system_config ADD COLUMN IF NOT EXISTS extra_delay_per_5_videos_ms integer DEFAULT 500;
ALTER TABLE public.system_config ADD COLUMN IF NOT EXISTS base_batch_delay_ms integer DEFAULT 3000;
ALTER TABLE public.system_config ADD COLUMN IF NOT EXISTS progressive_batch_delay_ms integer DEFAULT 1000;
ALTER TABLE public.system_config ADD COLUMN IF NOT EXISTS load_based_delay_cap_ms integer DEFAULT 2000;
ALTER TABLE public.system_config ADD COLUMN IF NOT EXISTS enable_manual_delay_override boolean DEFAULT false;