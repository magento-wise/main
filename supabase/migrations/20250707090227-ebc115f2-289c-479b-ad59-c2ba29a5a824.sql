-- Add avatar_url column to youtube_channels table
ALTER TABLE public.youtube_channels 
ADD COLUMN avatar_url TEXT,
ADD COLUMN channel_title TEXT,
ADD COLUMN video_count INTEGER DEFAULT 0,
ADD COLUMN avatar_extracted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN channel_description TEXT;

-- Create storage bucket for channel avatars
INSERT INTO storage.buckets (id, name, public) 
VALUES ('channel-avatars', 'channel-avatars', true);

-- Create storage policies for channel avatars
CREATE POLICY "Channel avatars are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'channel-avatars');

CREATE POLICY "Authenticated users can upload channel avatars" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'channel-avatars' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update channel avatars" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'channel-avatars' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete channel avatars" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'channel-avatars' AND auth.uid() IS NOT NULL);

-- Create index for faster avatar lookups
CREATE INDEX IF NOT EXISTS idx_youtube_channels_avatar_url ON public.youtube_channels(avatar_url);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_channel_id ON public.youtube_channels(channel_id);