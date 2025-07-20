-- PHASE 3: Complete restructuring with indexes, triggers, and RLS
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

-- Step 4: Create RLS policies for new tables
-- Videos - public read, admin write
CREATE POLICY "Anyone can view videos" ON public.videos
  FOR SELECT USING (true);

CREATE POLICY "Admin can manage videos" ON public.videos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid())
  );

-- YouTube API Keys - users manage their own
CREATE POLICY "Users can manage their own YouTube API keys" ON public.youtube_api_keys
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Service Usage - users view their own, system can insert
CREATE POLICY "Users can view their own service usage" ON public.service_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert service usage" ON public.service_usage
  FOR INSERT WITH CHECK (true);

-- WordPress Credentials - users manage their own
CREATE POLICY "Users can manage their own WP credentials" ON public.user_wp_credentials
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Step 5: Create unique constraints to prevent duplicates
ALTER TABLE public.youtube_api_keys 
ADD CONSTRAINT unique_user_active_youtube_key 
UNIQUE (user_id) DEFERRABLE INITIALLY DEFERRED;