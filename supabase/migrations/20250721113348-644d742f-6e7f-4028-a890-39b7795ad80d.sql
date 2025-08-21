-- New Database Schema for "New Suggestions" Tab
-- Fresh tables for YouTube channel-based article preview workflow

-- 1. YouTube Channels table
CREATE TABLE public.youtube_channels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  channel_url TEXT NOT NULL,
  active_status BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, channel_id)
);

-- 2. YouTube Videos table
CREATE TABLE public.youtube_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.youtube_channels(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  duration INTEGER, -- duration in seconds
  published_at TIMESTAMP WITH TIME ZONE,
  transcript TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Article Previews table
CREATE TABLE public.article_previews_new (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id UUID NOT NULL REFERENCES public.youtube_videos(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  summary TEXT NOT NULL,
  strategic_fit TEXT NOT NULL,
  strategic_value TEXT NOT NULL,
  script_summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejected_at TIMESTAMP WITH TIME ZONE,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(video_id, user_id)
);

-- 4. Articles table (updated)
CREATE TABLE public.articles_new (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  preview_id UUID REFERENCES public.article_previews_new(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  status TEXT NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'final_approval', 'published', 'rejected')),
  workflow_stage TEXT NOT NULL DEFAULT 'queued_for_generation',
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add featured_image_url column to existing article_previews table
ALTER TABLE public.article_previews ADD COLUMN IF NOT EXISTS featured_image_url TEXT;

-- Enable Row Level Security
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_previews_new ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles_new ENABLE ROW LEVEL SECURITY;

-- RLS Policies for youtube_channels
CREATE POLICY "Users can manage their own channels" ON public.youtube_channels
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for youtube_videos
CREATE POLICY "Users can view videos from their channels" ON public.youtube_videos
  FOR SELECT USING (
    channel_id IN (
      SELECT id FROM public.youtube_channels 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can manage video data" ON public.youtube_videos
  FOR ALL USING (true);

-- RLS Policies for article_previews_new
CREATE POLICY "Users can manage their own previews" ON public.article_previews_new
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for articles_new
CREATE POLICY "Users can manage their own articles" ON public.articles_new
  FOR ALL USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX idx_youtube_channels_active ON public.youtube_channels(user_id, active_status);
CREATE INDEX idx_youtube_videos_channel_id ON public.youtube_videos(channel_id);
CREATE INDEX idx_youtube_videos_video_id ON public.youtube_videos(video_id);
CREATE INDEX idx_article_previews_user_status ON public.article_previews_new(user_id, status);
CREATE INDEX idx_article_previews_video_id ON public.article_previews_new(video_id);
CREATE INDEX idx_articles_user_id ON public.articles_new(user_id);
CREATE INDEX idx_articles_preview_id ON public.articles_new(preview_id);

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_youtube_channels_updated_at
    BEFORE UPDATE ON public.youtube_channels
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_youtube_videos_updated_at
    BEFORE UPDATE ON public.youtube_videos
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_article_previews_new_updated_at
    BEFORE UPDATE ON public.article_previews_new
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_articles_new_updated_at
    BEFORE UPDATE ON public.articles_new
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();