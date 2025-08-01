-- Improve YouTube channels data isolation
-- Add direct user_id link and proper RLS policies

-- Add user_id column to youtube_channels table
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Update existing records to link to users through customers table
UPDATE public.youtube_channels 
SET user_id = (
    SELECT user_id FROM customers WHERE customers.id = youtube_channels.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Clean up any orphaned records
DELETE FROM public.youtube_channels 
WHERE user_id IS NULL;

-- Ensure RLS is enabled
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Service role can access youtube_channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can view their own channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can create their own channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can update their own channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can delete their own channels" ON public.youtube_channels;

-- Create user-specific RLS policies
CREATE POLICY "Users can view their own channels" 
  ON public.youtube_channels 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own channels" 
  ON public.youtube_channels 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own channels" 
  ON public.youtube_channels 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own channels" 
  ON public.youtube_channels 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Create service role policy for admin functions
CREATE POLICY "Service role can access all channels" 
  ON public.youtube_channels 
  FOR ALL 
  USING (auth.role() = 'service_role');

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_monitoring ON public.youtube_channels(user_id, monitoring_enabled, active_status);

-- Create a function to verify channel isolation
CREATE OR REPLACE FUNCTION verify_youtube_channel_isolation()
RETURNS TABLE (
    total_channels bigint,
    user_channels bigint,
    other_user_channels bigint,
    isolation_status text
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::bigint as total_channels,
        COUNT(CASE WHEN user_id = auth.uid() THEN 1 END)::bigint as user_channels,
        COUNT(CASE WHEN user_id != auth.uid() THEN 1 END)::bigint as other_user_channels,
        CASE 
            WHEN COUNT(CASE WHEN user_id != auth.uid() THEN 1 END) = 0 
            THEN 'ISOLATED' 
            ELSE 'NOT_ISOLATED' 
        END as isolation_status
    FROM public.youtube_channels;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION verify_youtube_channel_isolation() TO authenticated;

-- Create a function to get user's channels with proper isolation
CREATE OR REPLACE FUNCTION get_user_channels()
RETURNS TABLE (
    id uuid,
    channel_id text,
    channel_name text,
    channel_url text,
    avatar_url text,
    subscriber_count integer,
    video_count integer,
    view_count integer,
    active_status boolean,
    monitoring_enabled boolean,
    last_checked_at timestamp with time zone,
    last_video_processed text,
    min_views_threshold integer,
    processing_priority integer,
    created_at timestamp with time zone,
    updated_at timestamp with time zone
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        yc.id,
        yc.channel_id,
        yc.channel_name,
        yc.channel_url,
        yc.avatar_url,
        yc.subscriber_count,
        yc.video_count,
        yc.view_count,
        yc.active_status,
        yc.monitoring_enabled,
        yc.last_checked_at,
        yc.last_video_processed,
        yc.min_views_threshold,
        yc.processing_priority,
        yc.created_at,
        yc.updated_at
    FROM public.youtube_channels yc
    WHERE yc.user_id = auth.uid()
    ORDER BY yc.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_user_channels() TO authenticated; 