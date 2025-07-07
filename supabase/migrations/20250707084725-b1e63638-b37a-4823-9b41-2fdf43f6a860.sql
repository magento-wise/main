-- Update youtube_channels table to include avatar and metadata fields if they don't exist
DO $$ 
BEGIN
  -- Add avatar_url column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'youtube_channels' AND column_name = 'avatar_url') THEN
    ALTER TABLE youtube_channels ADD COLUMN avatar_url TEXT;
  END IF;
  
  -- Add channel_title column if it doesn't exist  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'youtube_channels' AND column_name = 'channel_title') THEN
    ALTER TABLE youtube_channels ADD COLUMN channel_title TEXT;
  END IF;
  
  -- Add video_count column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'youtube_channels' AND column_name = 'video_count') THEN
    ALTER TABLE youtube_channels ADD COLUMN video_count INTEGER DEFAULT 0;
  END IF;
  
  -- Add avatar_extracted_at column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'youtube_channels' AND column_name = 'avatar_extracted_at') THEN
    ALTER TABLE youtube_channels ADD COLUMN avatar_extracted_at TIMESTAMP WITH TIME ZONE;
  END IF;
  
  -- Add channel_description column if it doesn't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'youtube_channels' AND column_name = 'channel_description') THEN
    ALTER TABLE youtube_channels ADD COLUMN channel_description TEXT;
  END IF;
END $$;

-- Create storage bucket for channel avatars if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('channel-avatars', 'channel-avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies for channel avatars
DO $$
BEGIN
  -- Policy for public read access
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Channel avatars are publicly accessible'
  ) THEN
    CREATE POLICY "Channel avatars are publicly accessible" 
    ON storage.objects FOR SELECT 
    USING (bucket_id = 'channel-avatars');
  END IF;
  
  -- Policy for authenticated upload
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated users can upload channel avatars'
  ) THEN
    CREATE POLICY "Authenticated users can upload channel avatars" 
    ON storage.objects FOR INSERT 
    WITH CHECK (bucket_id = 'channel-avatars' AND auth.role() = 'authenticated');
  END IF;
  
  -- Policy for authenticated update
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated users can update channel avatars'
  ) THEN
    CREATE POLICY "Authenticated users can update channel avatars" 
    ON storage.objects FOR UPDATE 
    USING (bucket_id = 'channel-avatars' AND auth.role() = 'authenticated');
  END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_youtube_channels_avatar_extracted 
ON youtube_channels(avatar_extracted_at) 
WHERE avatar_extracted_at IS NULL;