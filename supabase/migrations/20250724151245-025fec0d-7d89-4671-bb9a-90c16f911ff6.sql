-- Add YouTube metadata fields to article_previews table
ALTER TABLE public.article_previews 
ADD COLUMN youtube_upload_date timestamp with time zone,
ADD COLUMN youtube_description text,
ADD COLUMN youtube_thumbnail_url text,
ADD COLUMN youtube_view_count bigint,
ADD COLUMN youtube_like_count bigint,
ADD COLUMN youtube_comment_count bigint,
ADD COLUMN youtube_data_fetched_at timestamp with time zone,
ADD COLUMN youtube_channel_id text;

-- Create index for faster queries by upload date
CREATE INDEX idx_article_previews_youtube_upload_date ON public.article_previews(youtube_upload_date);

-- Create index for video_id lookups
CREATE INDEX idx_article_previews_video_id ON public.article_previews(video_id);

COMMENT ON COLUMN public.article_previews.youtube_upload_date IS 'The original upload date from YouTube (publishedAt)';
COMMENT ON COLUMN public.article_previews.youtube_description IS 'Full description from YouTube';
COMMENT ON COLUMN public.article_previews.youtube_thumbnail_url IS 'High quality thumbnail URL from YouTube';
COMMENT ON COLUMN public.article_previews.youtube_view_count IS 'View count from YouTube statistics';
COMMENT ON COLUMN public.article_previews.youtube_like_count IS 'Like count from YouTube statistics';
COMMENT ON COLUMN public.article_previews.youtube_comment_count IS 'Comment count from YouTube statistics';
COMMENT ON COLUMN public.article_previews.youtube_data_fetched_at IS 'When YouTube metadata was last fetched and stored';
COMMENT ON COLUMN public.article_previews.youtube_channel_id IS 'YouTube channel ID for the video';