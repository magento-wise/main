-- PHASE 3 FIXED: Complete restructuring without problematic constraints
-- This phase adds performance optimizations and security

-- Step 1: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON public.videos(video_id);
CREATE INDEX IF NOT EXISTS idx_videos_channel_id ON public.videos(channel_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_user_id ON public.youtube_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_service_usage_user_id ON public.service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_user_wp_credentials_user_id ON public.user_wp_credentials(user_id);

-- Step 2: Add updated_at triggers for new tables
CREATE TRIGGER update_videos_updated_at
    BEFORE UPDATE ON public.videos
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_youtube_api_keys_updated_at
    BEFORE UPDATE ON public.youtube_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_usage_updated_at
    BEFORE UPDATE ON public.service_usage
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_wp_credentials_updated_at
    BEFORE UPDATE ON public.user_wp_credentials
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Step 3: Enable RLS on new tables
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_wp_credentials ENABLE ROW LEVEL SECURITY;